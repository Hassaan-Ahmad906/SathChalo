export type StudentSummary = {
  full_name: string;
  verification_status: 'draft' | 'pending' | 'verified' | 'rejected' | 'suspended' | 'deactivated';
  verification_valid_until: string | null;
};

// Presentation only. Protected operations always authorize against current server data.
export function studentAccess(profile: StudentSummary | null, now = Date.now()) {
  if (!profile) return { label: 'Student access', detail: 'Apply when you’re ready to join verified rides.', action: 'Apply for student access', approved: false };
  switch (profile.verification_status) {
    case 'verified':
      return profile.verification_valid_until && Date.parse(profile.verification_valid_until) > now
        ? { label: 'Student approved', detail: 'Your student access is ready.', action: 'View student approval', approved: true }
        : { label: 'Time to renew', detail: 'Ask your university reviewer to renew your student access.', action: 'View student status', approved: false };
    case 'pending': return { label: 'Under review', detail: 'Your university is reviewing your request.', action: 'View student request', approved: false };
    case 'rejected': return { label: 'An update is needed', detail: 'Check your reviewer’s feedback and update your request.', action: 'Update student request', approved: false };
    case 'suspended': case 'deactivated': return { label: 'Contact your university', detail: 'Your reviewer can help with your student access.', action: 'View student status', approved: false };
    default: return { label: 'Continue your request', detail: 'Your student profile is saved. Add your documents when ready.', action: 'Continue student request', approved: false };
  }
}
