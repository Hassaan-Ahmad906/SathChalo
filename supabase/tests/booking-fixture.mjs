// Synthetic, isolated test databases ONLY. Never run against hosted Supabase.
import { readFile, readdir } from 'node:fs/promises';
export const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
export const ids=Object.fromEntries(Object.entries({driver:1,alice:2,bob:3,otherCampus:4,outsider:5,pending:6,reviewer:7,
  university:11,university2:12,campus:21,campus2:22,campus3:23,car:31,ride:41,ride2:42,pickup:51,pickup2:52}).map(([key,n])=>[key,id(n)]));
export async function schemaSQL(){
  const directory=new URL('../migrations/',import.meta.url);
  const files=(await readdir(directory)).filter(name=>name.endsWith('.sql')).sort();
  return (await Promise.all([new URL('./auth-fixture.sql',import.meta.url),new URL('./storage-fixture.sql',import.meta.url),new URL('./realtime-fixture.sql',import.meta.url),
    ...files.map(file=>new URL(file,directory))].map(url=>readFile(url,'utf8')))).join('\n');
}
export function fixtureSQL(){
  const t=ids;
  const users=['driver','alice','bob','otherCampus','outsider','pending','reviewer'];
  const profiles=users.filter(key=>key!=='reviewer').map(key=>{
    const campus=key==='otherCampus'?t.campus2:key==='outsider'?t.campus3:t.campus;
    const uni=key==='outsider'?t.university2:t.university;
    return `('${t[key]}','${uni}','${campus}','Synthetic ${key}','test-${key}','${key==='pending'?'pending':'verified'}','${t.reviewer}',clock_timestamp(),'2099-01-01')`;
  });
  return `
    insert into auth.users values ${users.map(key=>`('${t[key]}','${key}@example.test')`).join(',')};
    insert into public.universities(id,slug,name,is_active) values
      ('${t.university}','test-north','Synthetic North',true),('${t.university2}','test-south','Synthetic South',true);
    insert into public.campuses(id,university_id,slug,name,city,is_active) values
      ('${t.campus}','${t.university}','main','Synthetic Main','Lahore',true),
      ('${t.campus2}','${t.university}','other','Synthetic Other','Lahore',true),
      ('${t.campus3}','${t.university2}','south','Synthetic South','Karachi',true);
    insert into public.profiles(id,university_id,campus_id,full_name,student_no,verification_status,verified_by,verified_at,verification_valid_until)
      values ${profiles.join(',')};
    insert into public.driver_credentials(user_id,university_id,campus_id,licence_class,expires_on,status,approved_vehicle_types,verified_by,verified_at)
      values('${t.driver}','${t.university}','${t.campus}','Motorcar','2099-01-01','verified',array['car'],'${t.reviewer}',clock_timestamp());
    insert into public.vehicles(id,driver_id,university_id,campus_id,vehicle_type,model,color,passenger_capacity,status,verified_by,verified_at)
      values('${t.car}','${t.driver}','${t.university}','${t.campus}','car','Synthetic Car','White',3,'verified','${t.reviewer}',clock_timestamp());
    insert into public.rides(id,driver_id,vehicle_id,university_id,campus_id,origin,destination,departure_at,seats_total,seats_remaining,approved_capacity_snapshot,contribution) values
      ('${t.ride}','${t.driver}','${t.car}','${t.university}','${t.campus}','Public library','Campus main gate',clock_timestamp()+interval '1 day',1,1,3,125.50),
      ('${t.ride2}','${t.driver}','${t.car}','${t.university}','${t.campus}','Public park','Campus east gate',clock_timestamp()+interval '1 day',1,1,3,150);
    insert into public.pickup_points(id,ride_id,label,sequence) values
      ('${t.pickup}','${t.ride}','Public library entrance',1),('${t.pickup2}','${t.ride2}','Public park entrance',1);
  `;
}
