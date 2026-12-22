/* Sign-in gate for the Workouts app. Uses the same Life OS account and local session. */
(function () {
  'use strict';

  const VERSION = '20261222d';
  const config = window.FAMILY_OS_CONFIG;
  let client = null;
  let idleTimer = null;
  let lastInteraction = Date.now();

  function $(id) { return document.getElementById(id); }

  function setStatus(message) {
    const node = $('wo-login-status');
    if (node) node.textContent = message || '';
  }

  function showApp(on) {
    $('wo-login').classList.toggle('is-hidden', on);
    $('wo-app').classList.toggle('is-hidden', !on);
  }

  function armIdle() {
    if (idleTimer) clearTimeout(idleTimer);
    if (!config.idleTimeoutMinutes || config.idleTimeoutMinutes < 1) return;
    lastInteraction = Date.now();
    idleTimer = setTimeout(() => signOut('Your session closed after a while without activity. Please sign in again.'), config.idleTimeoutMinutes * 60 * 1000);
  }

  async function signOut(reason) {
    if (idleTimer) clearTimeout(idleTimer);
    if (window.FamilyOSWorkout?.flush) {
      try {
        await Promise.race([
          window.FamilyOSWorkout.flush(),
          new Promise((resolve) => setTimeout(resolve, 4000))
        ]);
      } catch (error) {
        console.warn('Workout sync before sign-out did not finish.', error);
      }
    }
    if (window.FamilyOSWorkout) window.FamilyOSWorkout.clear();
    if (client) {
      try { await client.auth.signOut({ scope: 'global' }); } catch (error) { /* already signed out */ }
    }
    showApp(false);
    setStatus(reason || '');
  }

  async function approved() {
    const { data: { session } } = await client.auth.getSession();
    if (!session) return false;
    const { data: { user }, error } = await client.auth.getUser();
    if (error || !user?.email || user.email.toLowerCase() !== config.allowedEmail.toLowerCase()) {
      await signOut(user ? 'This account is not approved.' : '');
      return false;
    }
    return true;
  }

  async function openWorkouts() {
    if (!window.FamilyOSWorkout) throw new Error('Workout screen did not load.');
    showApp(true);
    armIdle();
    await window.FamilyOSWorkout.load({ client });
  }

  async function onSubmit(event) {
    event.preventDefault();
    const button = $('wo-login-button');
    button.disabled = true;
    setStatus('Checking your account...');
    const { error } = await client.auth.signInWithPassword({
      email: config.allowedEmail,
      password: $('wo-password').value
    });
    button.disabled = false;
    if (error) {
      setStatus('Your email or password did not work. Please try again.');
      return;
    }
    $('wo-password').value = '';
    setStatus('');
  }

  function registerWorker() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch((error) => {
      console.warn('Workouts offline shell was not installed.', error);
    });
  }

  function start() {
    registerWorker();
    $('wo-login-form')?.addEventListener('submit', onSubmit);
    $('wo-sign-out')?.addEventListener('click', () => signOut(''));
    document.addEventListener('pointerdown', () => { if ($('wo-app') && !$('wo-app').classList.contains('is-hidden')) armIdle(); });
    if (!window.supabase || !config?.supabaseUrl || !config.supabasePublishableKey) {
      setStatus('Workouts is not connected to its private database yet.');
      return;
    }
    client = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit', storage: window.localStorage }
    });
    client.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        showApp(false);
        return;
      }
      if (event === 'SIGNED_IN') openWorkouts().catch((error) => {
        console.error(error);
        setStatus('Workouts could not be opened.');
      });
    });
    approved().then((ok) => { if (ok) return openWorkouts(); }).catch((error) => {
      console.error(error);
      setStatus('Workouts could not be opened.');
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
