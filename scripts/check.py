# The workbook must give the same answers as the site.
import json;import os;R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/';from openpyxl import load_workbook
J=json.load(open(R+'model.json'));w=load_workbook(R+'public/Project Economics.xlsx',data_only=True);O=w['Scenarios'];bad=0
for c,x in zip('BCDE',[J['plan']]+J['list']):
    a=(O[c+'5'].value,round(O[c+'13'].value,2));b=(x['finish'],round(x['cost']['total'],2));print(c,a,b);bad+=a!=b
S=w['Sensitivity'];g=[[S.cell(6+i,2+j).value for j in range(4)] for i in range(5)];print(g==J['sens'],[S.cell(14+i,3).value for i in range(5)]==[r[0] for r in J['rev']]);bad+=g!=J['sens']
K=w['Closeout'];k=J['close'];z=[K[f'B{q}'].value for q in(5,6,7,10,13,14,15)];y=[k['sent'],k['day'],k['next'],k['paid'],k['left'],k['total'],k['reserve']];print(z==y,z);bad+=z!=y
Q=[w['Checks'][f'C{q}'].value for q in(*range(6,14),16,17)];print(O['B20'].value,w['Summary']['B15'].value,Q,'approval',[w['Schedule'][f'AC{q}'].value for q in(2,3,4,5)]);bad+=Q!=['PASS']*8+['MATCH']*2;assert not bad
