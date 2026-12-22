select
 to_regprocedure('public.get_student_review_queue(uuid,boolean)') is not null
   and to_regprocedure('public.open_student_review(uuid,boolean,uuid)') is not null
   and to_regprocedure('public.open_student_review_document(uuid,boolean,uuid,text)') is not null as staff_access_functions_exist,
 not has_function_privilege('anon','public.get_student_review_queue(uuid,boolean)','execute')
   and not has_function_privilege('authenticated','public.get_student_review_queue(uuid,boolean)','execute')
   and not has_function_privilege('anon','public.open_student_review(uuid,boolean,uuid)','execute')
   and not has_function_privilege('authenticated','public.open_student_review(uuid,boolean,uuid)','execute')
   and not has_function_privilege('anon','public.open_student_review_document(uuid,boolean,uuid,text)','execute')
   and not has_function_privilege('authenticated','public.open_student_review_document(uuid,boolean,uuid,text)','execute') as api_staff_reads_denied,
 has_function_privilege('service_role','public.get_student_review_queue(uuid,boolean)','execute')
   and has_function_privilege('service_role','public.open_student_review(uuid,boolean,uuid)','execute')
   and has_function_privilege('service_role','public.open_student_review_document(uuid,boolean,uuid,text)','execute') as trusted_staff_reads_allowed,
 not has_function_privilege('service_role','sathchalo_private.student_review_accessible(uuid,boolean,uuid)','execute')
   and not has_function_privilege('authenticated','sathchalo_private.student_review_accessible(uuid,boolean,uuid)','execute') as private_guard_not_exposed;
