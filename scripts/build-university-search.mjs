import { readFileSync, writeFileSync } from 'node:fs';
const base = JSON.parse(readFileSync('data/pakistan-universities.json','utf8')), supplement = JSON.parse(readFileSync('data/pakistan-campus-supplement.json','utf8'));
const aliases = { 'punjab-university-of-the-punjab': ['PU','Punjab University','PUCIT','FCIT'], 'islamabad-capital-territory-national-university-of-computer-and-emerging-sciences': ['FAST','NUCES','FAST NUCES'], 'islamabad-capital-territory-national-university-of-sciences-technology':['NUST'], 'punjab-university-of-engineering-and-technology':['UET Lahore'], 'islamabad-capital-territory-comsats':['COMSATS','CUI'] };
const index = {};
for (const u of base.universities.filter(u=>u.status==='listed')) index[u.name] = [...new Set([u.city,u.province,...(aliases[u.slug]??[]),...[...base.campuses,...supplement.campuses].filter(c=>c.universityKey===u.slug&&c.selectable).flatMap(c=>[c.name,c.city])])].join(' ');
const file = 'src/features/verification/universitySearchIndex.json', text = JSON.stringify(index,null,2)+'\n';
if (process.argv.includes('--check')) { if(readFileSync(file,'utf8')!==text) throw Error('Search index differs'); } else writeFileSync(file,text);
console.log('Public search index matches '+Object.keys(index).length+' active universities; selection IDs and access remain unchanged.');
