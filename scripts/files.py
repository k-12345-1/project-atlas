import os,json,subprocess,base64,re
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment,Border,Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
from openpyxl.utils import get_column_letter as L
from playwright.sync_api import sync_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';J=json.load(open(R+'model.json'));B=J['base'];C=J['start']
F='Arial';f=lambda **k:Font(name=F,size=k.pop('size',10),**k);INK='21201F';SO='5D5C57';hair=Border(bottom=Side(style='thin',color='D5D5CA'));DK=PatternFill('solid',fgColor='4B5352');PA=PatternFill('solid',fgColor='ECECE1')
USD='$#,##0;-$#,##0;$0';N1='#,##0.0';N0='#,##0';PC='0%'
wb=Workbook();S=wb.active;S.title='Summary';A,ST,SC,BU,OP,SE=[wb.create_sheet(n) for n in('Assumptions','Staffing','Schedule','Budget','Scenarios','Sensitivity')];CL=wb.create_sheet('Closeout');CK=wb.create_sheet('Checks',1)
def put(w,c,v,fm=None,font=None,fill=None,al=None,wrap=False):
    x=w[c];x.value=v;x.font=font or f(color=INK);x.alignment=Alignment(horizontal=al,vertical='center',wrap_text=wrap)
    if fm:x.number_format=fm
    if fill:x.fill=fill
    return x
def head(w,r,vs,c0=1):
    for i,v in enumerate(vs):
        x=w.cell(r,c0+i,v);x.font=f(bold=True,color='FFFFFF');x.fill=DK;x.alignment=Alignment(horizontal='left' if i==0 and c0==1 else 'center',vertical='center',wrap_text=True)
def title(w,t,s):
    w.sheet_view.showGridLines=False;put(w,'A1',t,font=f(size=18,bold=True,color=INK));put(w,'A2',s,font=f(color=SO));w.row_dimensions[1].height=28
def wid(w,d):
    for k,v in d.items():w.column_dimensions[k].width=v
# Assumptions
title(A,'Assumptions','Change the blue numbers and every tab updates. All of these are illustrative assumptions for a simulated engagement, except where noted.')
head(A,4,['Input','Value','Unit','Note']);wid(A,{'A':46,'B':14,'C':18,'D':78});G={};r=5
def sec(t):
    global r
    put(A,f'A{r}',t,font=f(bold=True,size=11));r+=1
def inp(k,l,v,u,n='',fm=N0):
    global r
    put(A,f'A{r}',l);put(A,f'B{r}',v,fm,f(color='0000FF'),PA,'right');put(A,f'C{r}',u,font=f(color=SO));put(A,f'D{r}',n,font=f(color=SO))
    for c in 'ABCD':A[f'{c}{r}'].border=hair
    G[k]=f'Assumptions!$B${r}';r+=1
sec('Project');inp('base','Tasks ordered',100,'tasks');inp('added','Tasks added since',B['added'],'tasks','Use a negative number to remove tasks');inp('days','Deadline',B['days'],'working days');inp('today','Today',B['today'],'working day');inp('setup','Kickoff',B['setupDays'],'days');inp('pack','Final check',B['packDays'],'days')
sec('Customer approval');inp('smp','Sample tasks',B['sample'],'tasks','The customer approves these before anything else is reviewed');inp('rep','Customer reply time',B['reply'],'working days','0 means they reply the same day')
sec('Writing');inp('writers','Writers',B['writers'],'people');inp('wh','Hours each',B['writerHours'],'a day','',N1);inp('dh','Hours to write a task',B['draftHours'],'hours','',N1);inp('rvh','Hours to fix a task sent back',B['revisionHours'],'hours','',N1);inp('fee','Pay per task',B['taskFee'],'dollars','Tacit’s public expert postings say pay is per task. The amount is mine.',USD)
sec('Review');inp('rev','Reviewers planned',B['reviewers'],'people');inp('revn','Reviewers working now',B['reviewersNow'],'people','One has been away since Day 19');inp('rh','Hours each',B['reviewerHours'],'a day','',N1);inp('hpr','Hours per review',B['reviewHours'],'hours','',N1);inp('rounds','Reviews per task',B['rounds'],'reviews','LifeSciBench tasks had at least two rounds of expert review');inp('rate','Sent back for changes',B['revisionRate']/100,'of tasks','',PC);inp('rr','Review pay',B['reviewRate'],'dollars an hour','',USD)
sec('Other costs');inp('co','Coordinators',B['coordinators'],'people');inp('coh','Hours each on this project',B['coordHours'],'a day','',N1);inp('cor','Coordinator pay',B['coordRate'],'dollars an hour','',USD);inp('fx','Tools and automated checks',B['fixed'],'dollars','',USD);inp('bud','Delivery budget',B['budget'],'dollars','What we can spend. This is not revenue.',USD);inp('lim','Spending authority',B['limit'],'dollars','Illustrative. The extra cost I can approve alone. Above this, I keep the cheapest option and ask first',USD);inp('con','What the customer pays',B['contract'],'dollars','Example only',USD)
sec('Status today');inp('acc','Approved',C['accepted'],'tasks');inp('wai','Waiting for review',C['waiting'],'tasks');inp('rvs','Being revised',C['revising'],'tasks');inp('dra','Being written',C['drafting'],'tasks','Counted as half written')
sec('Option: move writers to review');inp('sp','Writers who switch',B['shiftPeople'],'people');inp('sh','Review hours each',B['shiftHours'],'a day','',N1);inp('sr','Days to train',B['shiftReady'],'days');inp('stn','Training time each',B['shiftTraining'],'hours','',N1)
sec('Option: bring in new reviewers');inp('ap','New reviewers',B['addPeople'],'people');inp('ah','Hours each',B['addHours'],'a day','',N1);inp('ar','Days to start',B['addReady'],'days');inp('af','Setup fee each',B['addFee'],'dollars','',USD)
sec('Ending of the example');inp('hd','Tasks held back',B['held'],'tasks');inp('eh','Outside expert time',B['expertHours'],'hours a task','',N1);inp('er','Outside expert pay',B['expertRate'],'dollars an hour','',USD);inp('hdays','Extra days of coordination',B['holdDays'],'days')
A.freeze_panes='A5';g=G;T=f"({g['base']}+{g['added']})"
# Staffing
title(ST,'Staffing','Hours needed against hours available. Review is the limit in the original plan.')
wid(ST,{'A':46,'B':16,'C':16});head(ST,4,['','Writing','Review'])
rows=[('Hours for one task',f"={g['dh']}+{g['rate']}*{g['rvh']}",f"=({g['rounds']}+{g['rate']})*{g['hpr']}",'0.00'),('Hours for all tasks',f'={T}*B5',f'={T}*C5',N0),('Hours available a day',f"={g['writers']}*{g['wh']}",f"={g['rev']}*{g['rh']}",N1),('Hours available before the deadline',f"=B7*({g['days']}-{g['setup']}-{g['pack']})",f"=IF(Schedule!$AC$2=0,C7*({g['days']}-{g['setup']}-{g['pack']}),Schedule!$AC$2+C7*MAX(0,{g['days']}-{g['pack']}-Schedule!$AC$4))",N0),('Share of hours used','=IF(B8=0,"n/a",B6/B8)','=IF(C8=0,"n/a",C6/C8)',PC),('Missing hours','=MAX(0,B6-B8)','=MAX(0,C6-C8)',N0)]
for i,(l,a,b,fm) in enumerate(rows):
    q=5+i;put(ST,f'A{q}',l);put(ST,f'B{q}',a,fm,al='right');put(ST,f'C{q}',b,fm,al='right')
    for c in 'ABC':ST[f'{c}{q}'].border=hair
put(ST,'A12','Work left today',font=f(bold=True,size=11));dr=f"MAX(0,{g['dra']}+MIN(0,{g['added']}))";ad=f"MAX(0,{g['added']})"
for q,l,v in ((13,'Writing hours left',f"={dr}*({g['dh']}/2+{g['rate']}*{g['rvh']})+{ad}*B5+{g['rvs']}*{g['rvh']}+{g['wai']}*{g['rate']}*{g['rvh']}"),(14,'Review hours ready now',f"={g['wai']}*{g['rounds']}*{g['hpr']}"),(15,'Review hours that need writing first',f"=({dr}+{ad})*C5+{g['wai']}*{g['rate']}*{g['hpr']}+{g['rvs']}*{g['hpr']}"),(16,'Review hours left','=B14+B15')):
    put(ST,f'A{q}',l);put(ST,f'B{q}',v,N1,al='right');ST[f'A{q}'].border=hair;ST[f'B{q}'].border=hair
# Schedule
title(SC,'Schedule','Day by day. Reviewers can only review what has been written.')
N=120;blocks=[('Original plan',g['setup'],'Staffing!$B$6','0','Staffing!$C$6','Staffing!$B$7',lambda d:'Staffing!$C$7')]
now=f"{g['revn']}*{g['rh']}";W='Staffing!$B$7'
blocks+=[('Keep going',g['today'],'Staffing!$B$13','Staffing!$B$14','Staffing!$B$15',W,lambda d:now),
('Move writers to review',g['today'],'Staffing!$B$13','Staffing!$B$14','Staffing!$B$15',f"MAX(0,{W}-MIN({g['sp']},{g['writers']})*{g['wh']})",lambda d:f"{now}+IF({d}>{g['today']}+{g['sr']},MIN({g['sp']},{g['writers']})*{g['sh']},0)"),
('Bring in new reviewers',g['today'],'Staffing!$B$13','Staffing!$B$14','Staffing!$B$15',W,lambda d:f"{now}+IF({d}>{g['today']}+{g['ar']},{g['ap']}*{g['ah']},0)")]
head(SC,5,['Day']);SC.column_dimensions['A'].width=7;FIN=[]
for bi,(n,s0,wi,ri,ui,wc,rc) in enumerate(blocks):
    c=[L(2+bi*6+i) for i in range(6)];put(SC,f'{c[0]}4',n,font=f(bold=True,size=11));head(SC,5,['Writing left','Not ready yet','Review hours available','Review done','Ready and waiting','Finished'],2+bi*6)
    for x in c:SC.column_dimensions[x].width=11
    for i in range(N):
        q=6+i;d=f'$A{q}'
        pv=lambda col,init:init if i==0 else f'IF({d}-1<={s0},{init},{col}{q-1})'
        w0,u0,r0=pv(c[0],wi),pv(c[1],ui),pv(c[4],ri)
        put(SC,f'{c[0]}{q}',f'=IF({d}<={s0},{wi},MAX(0,ROUND({w0}-{wc},8)))',N1)
        put(SC,f'{c[1]}{q}',f'=IF({d}<={s0},{ui},IF({c[0]}{q}<=0,0,MAX(0,{u0}-({w0}-{c[0]}{q})*{ui}/{wi})))',N1)
        cap=rc(d)
        if bi==0:
            seen='0' if i==0 else f'Z{q-1}';sent='0' if i==0 else f'AA{q-1}'
            cap=f"IF($AC$2=0,{cap},IF({sent}=0,MIN({cap},MAX(0,$AC$2-{seen})),IF({d}>{sent}+{g['rep']},{cap},0)))"
            put(SC,f'Z{q}',f'={seen}+{c[3]}{q}',N1);put(SC,f'AA{q}',f'=IF({sent}>0,{sent},IF(AND($AC$2>0,Z{q}>=$AC$2-0.000001),{d},0))',N0)
        put(SC,f'{c[2]}{q}',f'=IF({d}<={s0},0,{cap})',N1)
        put(SC,f'{c[3]}{q}',f'=IF({d}<={s0},0,MIN({r0}+{u0}-{c[1]}{q},{c[2]}{q}))',N1)
        put(SC,f'{c[4]}{q}',f'=IF({d}<={s0},{ri},MAX(0,ROUND({r0}+{u0}-{c[1]}{q}-{c[3]}{q},8)))',N1)
        put(SC,f'{c[5]}{q}',f'=IF(AND({d}>{s0},{c[0]}{q}+{c[1]}{q}+{c[4]}{q}<=0.000001),1,0)',N0,al='center')
    FIN.append(f"IFERROR(MATCH(1,Schedule!${c[5]}$6:${c[5]}${5+N},0)+{g['pack']},\"Never\")")
for i in range(N):put(SC,f'A{6+i}',i+1,N0)
head(SC,5,['Review so far','Day samples sent'],26)
for q,l,v,fm in((2,'Review hours for the samples',f"=MIN({g['smp']},{T})*Staffing!C5",N1),(3,'Day samples sent','=IF(AC2=0,0,MAX(AA6:AA125))',N0),(4,'Day customer approves',f"=IF(AC2=0,{g['setup']},AC3+{g['rep']})",N0),(5,'Last safe approval day',f"={g['days']}-{g['pack']}-ROUNDUP(ROUND((Staffing!C6-AC2)/Staffing!C7,8),0)",N0)):put(SC,f'AB{q}',l,font=f(color=SO));put(SC,f'AC{q}',v,fm,f(bold=True),al='right')
SC.column_dimensions['AB'].width=30;SC.column_dimensions['Z'].width=11;SC.column_dimensions['AA'].width=11
SC.row_dimensions[5].height=42;SC.freeze_panes='B6'
# Scenarios
title(OP,'Scenarios','Compares the ways to respond on Day 20. I recommend the cheapest one that leaves a spare day, if the extra cost is within what I can approve alone. If not, I keep the cheapest that works and ask first.')
wid(OP,{'A':40,'B':19,'C':19,'D':22,'E':22});head(OP,4,['','Original plan','Keep going','Move writers to review','Bring in new reviewers']);OP.row_dimensions[4].height=30
tr=f"MIN({g['sp']},{g['writers']})*{g['stn']}*{g['rr']}";ex=['0','0',tr,f"{g['ap']}*{g['af']}"]
lab=['Finish day','Spare days','Writer pay','First and second reviews','Repeat reviews','Coordination','Tools and automated checks','Cost of the fix','Total cost','Compared with plan','Left in the budget','Meets the date','Within budget','Works']
for i,l in enumerate(lab):put(OP,f'A{5+i}',l,font=f(bold=l in('Total cost','Works')));OP[f'A{5+i}'].border=hair
for j,c in enumerate('BCDE'):
    v=['='+FIN[j],f'=IF(ISNUMBER({c}5),{g["days"]}-{c}5,"n/a")',f"={T}*{g['fee']}",f"={T}*{g['rounds']}*{g['hpr']}*{g['rr']}",f"={T}*{g['rate']}*{g['hpr']}*{g['rr']}",f"=IF(ISNUMBER({c}5),{c}5,0)*{g['co']}*{g['coh']}*{g['cor']}",f"={g['fx']}",'='+ex[j],f'=SUM({c}7:{c}12)',f'={c}13-$B$13',f"={g['bud']}-{c}13",f"=IF(ISNUMBER({c}5),IF({c}5<={g['days']},\"Yes\",\"No\"),\"No\")",f'=IF({c}15>=0,"Yes","No")',f'=IF(AND({c}16="Yes",{c}17="Yes"),"Yes","No")']
    for i,x in enumerate(v):put(OP,f'{c}{5+i}',x,N0 if i<2 else USD,f(bold=i in(8,13),color=INK),al='right');OP[f'{c}{5+i}'].border=hair
put(OP,'A20','Recommendation',font=f(bold=True,size=12))
put(OP,'B20','=IF(COUNTIF(C18:E18,"Yes")=0,"None works. Change the scope, date, or budget with the customer.",INDEX(C4:E4,MATCH(1,C22:E22,0)))',font=f(bold=True,size=12))
put(OP,'A22','Recommended (1 = yes)',font=f(color=SO));put(OP,'A23','Cheapest that works (1 = yes)',font=f(color=SO))
for c in 'CDE':put(OP,f'{c}21',f'=IF({c}18="Yes",{c}13+IF(AND({c}6>=1,{c}13-MIN($C$24:$E$24)<='+g['lim']+'),0,1E+9),1E+99)','0',f(color='FFFFFF'));put(OP,f'{c}24',f'=IF({c}18="Yes",{c}13,1E+99)','0',f(color='FFFFFF'));put(OP,f'{c}23',f'=IF(AND({c}18="Yes",{c}24=MIN($C$24:$E$24)),1,0)',N0,f(color=SO),al='right');put(OP,f'{c}22',f'=IF(AND({c}18="Yes",{c}21=MIN($C$21:$E$21)),1,0)',N0,f(color=SO),al='right')
OP.conditional_formatting.add('B16:E18',FormulaRule(formula=['B16="No"'],font=Font(name=F,color='8A2438',bold=True)))
# Budget
title(BU,'Budget','Plan against forecast. The forecast uses the recommended option, or today’s pace if none works.')
wid(BU,{'A':34,'B':16,'C':16,'D':16,'E':44});head(BU,4,['Cost','Plan','Forecast','Difference','How it is worked out'])
pick='IF(COUNTIF(Scenarios!$C$18:$E$18,"Yes")=0,1,MATCH(1,Scenarios!$C$22:$E$22,0))'
for i,(l,n) in enumerate((('Writer pay','Tasks × pay per task'),('First and second reviews','Tasks × reviews × hours × rate'),('Repeat reviews','Tasks × share sent back × hours × rate'),('Coordination','People × hours × rate × days'),('Tools and automated checks','Fixed amount'),('Cost of the fix','Training or setup fees'))):
    q=5+i;o=7+i;put(BU,f'A{q}',l);put(BU,f'B{q}',f'=Scenarios!B{o}',USD);put(BU,f'C{q}',f'=INDEX(Scenarios!C{o}:E{o},{pick})',USD);put(BU,f'D{q}',f'=C{q}-B{q}',USD);put(BU,f'E{q}',n,font=f(color=SO))
put(BU,'A11','Total',font=f(bold=True))
for c in 'BCD':put(BU,f'{c}11',f'=SUM({c}5:{c}10)',USD,f(bold=True))
put(BU,'A12','Delivery budget');put(BU,'A13','Left in the budget');put(BU,'A15','What the customer pays (example)');put(BU,'A16','Left after delivery costs');put(BU,'A17','As a share of the price')
for c in 'BC':
    for q,v,fm in((12,f"={g['bud']}",USD),(13,f'={c}12-{c}11',USD),(15,f"={g['con']}",USD),(16,f'={c}15-{c}11',USD),(17,f'=IF({c}15=0,"n/a",{c}16/{c}15)',PC)):put(BU,f'{c}{q}',v,fm)
for q in [*range(5,14),15,16,17]:
    for c in 'ABCDE':BU[f'{c}{q}'].border=hair
# Sensitivity
title(SE,'Sensitivity','Finish day at today’s pace if review staffing or the share sent back changes. These use the review limit, so check the Schedule tab if writing becomes the limit.')
wid(SE,{'A':30,**{c:15 for c in 'BCDE'}});head(SE,4,['Reviewers working','2.5 hours a day','3 hours a day','3.5 hours a day','4 hours a day'])
for i,h in enumerate((2.5,3,3.5,4)):put(SE,f'{L(2+i)}5',h,N1,f(color='0000FF'),al='center')
put(SE,'A5','Hours each',font=f(color=SO))
for i,n in enumerate((2,3,4,5,6)):
    put(SE,f'A{6+i}',n,N0,f(color='0000FF'),al='left')
    for c in 'BCDE':put(SE,f'{c}{6+i}',f"={g['today']}+ROUNDUP(ROUND(Staffing!$B$16/($A{6+i}*{c}$5),8),0)+{g['pack']}",N0,al='center')
head(SE,13,['Share sent back','Review hours left','Finish day'])
for i,n in enumerate((.1,.2,.3,.4,.5)):
    q=14+i;put(SE,f'A{q}',n,PC,f(color='0000FF'),al='left');put(SE,f'B{q}',f"=({dr}+{ad})*({g['rounds']}+A{q})*{g['hpr']}+{g['wai']}*({g['rounds']}+A{q})*{g['hpr']}+{g['rvs']}*{g['hpr']}",N1,al='center');put(SE,f'C{q}',f"={g['today']}+ROUNDUP(ROUND(B{q}/({now}),8),0)+{g['pack']}",N0,al='center')
SE.conditional_formatting.add('B6:E10',FormulaRule(formula=[f"B6>{g['days']}"],font=Font(name=F,color='8A2438',bold=True)));put(SE,'A20','Red means later than the deadline.',font=f(color=SO))
# Closeout
title(CL,'Closeout','The end of the original example. 98 tasks are ready and two are held, so the final cost is still a forecast.');wid(CL,{'A':46,'B':18,'C':60});head(CL,4,['','Amount','Note'])
ft='IF(COUNTIF(Scenarios!$C$18:$E$18,"Yes")=0,Scenarios!C{0},INDEX(Scenarios!C{0}:E{0},'+pick+'))'
for i,(l,v,fm,n) in enumerate((('Tasks ready',f"={T}-{g['hd']}",N0,''),('Day ready','='+ft.format(5),N0,''),('Findings promised by','=IF(ISNUMBER(B6),B6+'+g['hdays']+',"n/a")',N0,''),('Forecast before the two tasks were held','='+ft.format(13),USD,'From the Scenarios tab'),('Writer pay not yet due',f"={g['hd']}*{g['fee']}",USD,'Paid when the held tasks are approved'),('Paid so far','=B8-B9',USD,''),('Outside expert',f"={g['hd']}*{g['eh']}*{g['er']}",USD,'Fits the budget. More than this needs approval'),('Extra coordination',f"={g['hdays']}*{g['co']}*{g['coh']}*{g['cor']}",USD,''),('Still to pay','=B9+B11+B12',USD,''),('Forecast total','=B10+B13',USD,'A late fee is not included'),('Left in the budget',f"={g['bud']}-B14",USD,''))):
    q=5+i;b_=l in('Paid so far','Still to pay','Forecast total');put(CL,f'A{q}',l,font=f(bold=b_));put(CL,f'B{q}',v,fm,f(bold=b_),al='right');put(CL,f'C{q}',n,font=f(color=SO))
    for c in 'ABC':CL[f'{c}{q}'].border=hair
# Summary
title(S,'Project Atlas: project economics','Katie Robinson. This is the original example, with my own assumptions. It does not change when you edit the website.');wid(S,{'A':38,'B':20,'C':20,'D':34})
put(S,'A4','="Recommendation: "&Scenarios!B20',font=f(size=14,bold=True));S.row_dimensions[4].height=26
head(S,6,['','Today’s pace','Recommended'])
rp=lambda q:f'=IF(COUNTIF(Scenarios!$C$18:$E$18,"Yes")=0,"None",INDEX(Scenarios!C{q}:E{q},{pick}))'
for i,(l,q,fm) in enumerate((('Finish day',5,N0),('Spare days',6,N0),('Total cost',13,USD),('Compared with plan',14,USD),('Left in the budget',15,USD))):
    z=7+i;put(S,f'A{z}',l);put(S,f'B{z}',f'=Scenarios!C{q}',fm,al='right');put(S,f'C{z}',rp(q),fm,al='right')
    for c in 'ABC':S[f'{c}{z}'].border=hair
put(S,'A13','="Review is the limit. "&TEXT(Staffing!B16,"0")&" hours are left, and "&'+f"{g['revn']}"+'&" reviewers can do "&TEXT('+now+',"0.0")&" a day."')
put(S,'A15','Checks',font=f(bold=True));put(S,'B15','=IF(COUNTIF(Checks!C6:C13,"PASS")=8,"ALL PASS","SEE CHECKS TAB")',font=f(bold=True),al='right')
# Checks
title(CK,'Checks','Each line tests one thing that has to be true. The results update when you change an input.');wid(CK,{'A':46,'B':76,'C':14});head(CK,4,['Check','What it compares','Result'])
Y=lambda t:f'=IF({t},"PASS","CHECK")';P=J['plan'];LS=J['list']
CKS=[('Every task is counted once','The four status counts against the tasks ordered',Y(f"{g['acc']}+{g['wai']}+{g['rvs']}+{g['dra']}={g['base']}")),
('Spending equals the sum of its parts','Every option’s total against its six cost lines',Y('SUMPRODUCT(ABS(Scenarios!B7:E7+Scenarios!B8:E8+Scenarios!B9:E9+Scenarios!B10:E10+Scenarios!B11:E11+Scenarios!B12:E12-Scenarios!B13:E13))<0.01')),
('Paid plus still to pay equals the forecast','Closeout tab against the recommended option and the held tasks',Y("AND(ABS(Closeout!B10+Closeout!B13-Closeout!B14)<0.01,ABS(Closeout!B14-Closeout!B8-Closeout!B11-Closeout!B12)<0.01)")),
('The budget uses the recommended option','Budget tab against the option marked on the Scenarios tab',Y(f'AND(SUM(Scenarios!C22:E22)=1,ABS(Budget!C11-INDEX(Scenarios!C13:E13,{pick}))<0.01)')),
('Only samples are reviewed before approval','Review hours up to the approval day against the sample hours',Y('OR(Schedule!AC2=0,ABS(SUMIFS(Schedule!E6:E125,Schedule!A6:A125,"<="&Schedule!AC4)-Schedule!AC2)<0.01)')),
('The approval date protects the deadline','Approval day against the last safe approval day',Y('Schedule!AC4<=Schedule!AC5')),
('Extra spending is within my limit','Recommended option against the cheapest that works',Y(f"IF(COUNTIF(Scenarios!C18:E18,\"Yes\")=0,FALSE,INDEX(Scenarios!C13:E13,{pick})-MIN(Scenarios!C24:E24)<={g['lim']})")),
('Every option finishes in the schedule','All four finish days fall within 120 days',Y('COUNT(Scenarios!B5:E5)=4')),
('Finish days match the website',f"Website example: {', '.join(str(x['finish']) for x in [P]+LS)}",Y('AND('+','.join(f"Scenarios!{c}5={x['finish']}" for c,x in zip('BCDE',[P]+LS))+')')),
('Total costs match the website','Website example: '+', '.join(f"${round(x['cost']['total']):,}" for x in [P]+LS),Y('AND('+','.join(f"ABS(Scenarios!{c}13-{x['cost']['total']})<0.01" for c,x in zip('BCDE',[P]+LS))+')'))]
put(CK,'A5','Model integrity',font=f(bold=True,size=11));put(CK,'A15','Original example comparison',font=f(bold=True,size=11))
for i,(l,n,v) in enumerate(CKS):
    q=6+i if i<8 else 8+i
    if i>=8:v=v.replace('"PASS","CHECK"','"MATCH","MODIFIED"')
    put(CK,f'A{q}',l);put(CK,f'B{q}',n,font=f(color=SO));put(CK,f'C{q}',v,font=f(bold=True),al='center')
    for c in 'ABC':CK[f'{c}{q}'].border=hair
CK.conditional_formatting.add('C6:C13',FormulaRule(formula=['C6="CHECK"'],font=Font(name=F,color='8A2438',bold=True)))
put(CK,'A19','MODIFIED is not an error. It means you changed an input, so the numbers no longer match the example on the website.',font=f(color=SO));CK.freeze_panes='A5'
put(S,'A20','Blue numbers on the Assumptions tab can be changed. Black numbers are formulas.',font=f(color=SO))
for w in wb:w.page_setup.orientation='landscape';w.page_setup.fitToWidth=1;w.page_setup.fitToHeight=1;w.sheet_properties.pageSetUpPr.fitToPage=True;w.sheet_properties.tabColor='4B5352'
wb.properties.creator='Katie Robinson';wb.save(R+'public/Project Economics.xlsx')
# PDFs
css=open(R+'docs/index.html').read();css=css[css.index('<style>')+7:css.index('</style>')]
NOTE='<p class="k">Project Atlas. Simulated engagement with illustrative assumptions.</p>'
with sync_playwright() as p:
    b=p.chromium.launch()
    for n,k in(('Executive Brief','brief'),('Customer Update','update')):
        x=b.new_page();x.set_content(f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>{n}</title><style>{css}@page{{size:Letter;margin:0}}body{{background:#fff;font-size:11pt}}.doc{{border:0!important;border-radius:0;padding:.6in .85in!important;max-width:none!important;background:#fff}}.doc h1{{font-size:20pt}}.doc h2{{font-size:13pt;margin-top:16pt}}.doc .lead{{font-size:13pt}}.doc .k{{font-size:9.5pt}}.doc td,.doc th{{padding:5pt 12pt 5pt 0}}.doc h2{{margin-top:13pt!important}}.doc .k:last-child{{margin-top:14pt!important}}</style></head><body><article class="doc">{J[k]}{NOTE if k=="brief" else ""}</article></body></html>');x.wait_for_timeout(300);x.pdf(path=R+f'public/{n}.pdf',prefer_css_page_size=True,print_background=True)
