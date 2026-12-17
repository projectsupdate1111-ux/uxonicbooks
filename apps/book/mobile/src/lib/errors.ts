export function friendlyError(error: unknown): string {
 if(error && typeof error==='object' && 'issues' in error && Array.isArray(error.issues)){
  return error.issues.map((issue: {path?: unknown[];message?: string}) => (issue.path?.join(' › ') || 'Form')+': '+(issue.message||'Check this value').replace('validation.','').replaceAll('_',' ')).join('\n');
 }
  const message =
    error && typeof error === "object" && "message" in error
      ? String(error.message)
      : "";
  if (/payment_verification_pending/.test(message)) return 'Payment confirmation is saved. Retry verification before making another payment.';
 if (/location_permission_denied/.test(message)) return 'Allow foreground location in device settings to check in.';
 if (/location_unavailable/.test(message)) return 'Turn on location services, move to an area with GPS reception and try again.';
 if (/not_an_employee/.test(message)) return 'Ask your administrator to link your account to an employee record.';
 if (/invalid_date/.test(message)) return 'Enter a valid calendar date in YYYY-MM-DD format.';
 if (/document_not_draft/.test(message)) return 'This document is no longer a draft. Refresh to see its current status.';
 if (/invalid_payment_amount/.test(message)) return 'Enter a positive payment no greater than the outstanding balance of an issued invoice.';
 if (/record_not_found/.test(message)) return 'This record is unavailable or has been removed.';
 if (/invalid_input|product_required/.test(message)) return 'Check the required fields and choose at least one valid product.';
 if (/payments_not_enabled|native_checkout_required/.test(message)) return 'Use the installed app for online checkout, or contact UXONIC for payment instructions.';
 if (/sharing_unavailable/.test(message)) return 'Sharing is unavailable on this device.';
 if (/network|fetch|offline/i.test(message))
    return "Unable to connect. Check your connection and try again.";
  if (/Invalid login credentials/i.test(message))
    return "The email or password is incorrect.";
  if (/Email not confirmed/i.test(message))
    return "Confirm your email before signing in.";
  if (/email.address.not.authorized|email_address_not_authorized/i.test(message))
    return "Confirmation email could not be sent to this address. Configure custom SMTP in Supabase Authentication, then try again.";
  if (/over_email_send_rate_limit|email rate limit exceeded/i.test(message))
    return "Supabase's email sending limit has been reached. Configure custom SMTP or try again later.";
  if (/error sending confirmation email|error sending email|failed to send email/i.test(message))
    return "Supabase could not send the confirmation email. Check the SMTP settings and Auth logs, then try again.";
  if (/user already registered|user_already_exists/i.test(message))
    return "An account with this email already exists. Sign in or reset your password.";
  if (/signup is disabled|signups not allowed|email signups are disabled/i.test(message))
    return "Email account creation is disabled in Supabase Authentication settings.";
  if (/database error saving new user/i.test(message))
    return "Supabase could not create the account. Check the Auth and database logs for the user creation trigger error.";
  if (/rate.limit|too many|security purposes/i.test(message))
    return "Please wait a moment before trying again.";
  if (/write_not_allowed|forbidden/i.test(message))
    return "Your workspace is read-only or you do not have permission for this action.";
  if (/invalid_auth_link|code verifier|expired|flow_state/i.test(message))
    return "This sign-in link has expired or belongs to another device. Request a new link on this device.";
  if (/google_expo_go_unsupported/i.test(message))
    return "Google sign-in redirect needs the installed UXONIC app. Expo Go cannot receive this app callback.";
  if (/oauth_callback_missing/i.test(message))
    return "Google sign-in returned without an app session. Check the browser's final URL and try again.";
  if (/oauth_redirect_mismatch/i.test(message))
    return "The installed app requested the wrong Google redirect. Reload the current mobile project and try again.";
  if (/auth_callback_timeout/i.test(message))
    return "Sign-in is taking too long. Check your connection, then try Google sign-in again.";
  if (/auth_session_missing/i.test(message))
    return "Google sign-in did not create a session. Please try again.";
  if (/google_native_not_configured/i.test(message))
    return "Google sign-in needs the Google Web Client ID in the app configuration.";
  if (/google_signin_cancelled/i.test(message))
    return "Google sign-in was cancelled.";
  if (/google_id_token_missing/i.test(message))
    return "Google did not return an identity token. Check the Google Cloud OAuth client setup.";
  if (/DEVELOPER_ERROR|api_exception.*10/i.test(message))
    return "Google rejected this Android build. Check the Android OAuth client package name and signing SHA-1 in Google Cloud.";
  if (/transfer_admin_first/i.test(message))
    return "Transfer workspace administration before deleting your account.";
  if (/not_configured/i.test(message))
    return "Add the public Supabase environment values and restart the app.";
  // Phase 3 — payment / checkout
  if (/payment_cancelled|cancelled by user/i.test(message))
    return "Payment was cancelled. You can try again when you're ready.";
  if (/payment_failed|payment.*failed/i.test(message))
    return "Payment could not be completed. Check your card details and try again.";
  if (/signature.*invalid|verification.*failed/i.test(message))
    return "Payment verification failed. Contact support if the amount was deducted.";
  if (/checkout.*unavailable|online.*not.*enabled/i.test(message))
    return "Online payment is not available right now. Use UPI or bank transfer to renew.";
  if (/plan.*not.*found|invalid.*plan/i.test(message))
    return "The selected plan is no longer available. Please choose another plan.";
  if (/already.*active|subscription.*exists/i.test(message))
    return "Your workspace already has an active subscription.";
  // Phase 3 — support tickets
  if (/ticket.*not.*found|no.*ticket/i.test(message))
    return "This support ticket could not be found.";
  if (/ticket.*closed/i.test(message))
    return "This ticket is closed and cannot receive new replies.";
  return "Something went wrong. Please try again.";
}
