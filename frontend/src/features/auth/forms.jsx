import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { Eye, EyeOff, LockKeyhole, ArrowRight, Mail, CheckCircle2 } from 'lucide-react';
import { LovableMark } from '@lovable.dev/cloud-auth-js/react';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable/index';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Brand } from '@/components/ulb/public';
import { useAccount } from './session';
function GoogleMark() { return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>; }
export function AuthPage({ mode }: { mode: 'login' | 'signup' | 'forgot' | 'reset' }) {
  const navigate = useNavigate();
  const {user, ready} = useAccount();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [recovery, setRecovery] = useState(false);
  useEffect(() => {
    if (mode === 'reset') setRecovery(new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery');
  }, [mode]);
  useEffect(() => { if (ready && user && (mode === 'login' || mode === 'signup')) void navigate({to: '/account', replace: true}); }, [user, ready, mode, navigate]);
  const signup = mode === 'signup';
  const title = signup ? 'Créer mon compte' : mode === 'forgot' ? 'Mot de passe oublié' : mode === 'reset' ? 'Nouveau mot de passe' : 'Heureux de te retrouver.';
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setSuccess('');
    if ((signup || mode === 'reset') && password !== confirm) {setError('Les mots de passe ne correspondent pas.'); return;}
    setBusy(true);
    try {
      if (signup) {
        const result = await supabase.auth.signUp({email, password, options: {emailRedirectTo: window.location.origin}});
        if (result.error) throw result.error;
        if (!result.data.session) setSuccess('Vérifie ta boîte email pour confirmer ton compte avant de te connecter.');
        else await navigate({to: '/account'});
      } else if (mode === 'forgot') {
        const {error} = await supabase.auth.resetPasswordForEmail(email, {redirectTo: `${window.location.origin}/reset-password`});
        if (error) throw error;
        setSuccess('Si cette adresse possède un compte, tu recevras un lien pour choisir un nouveau mot de passe.');
      } else if (mode === 'reset') {
        if (!recovery) throw new Error('Ce lien est invalide. Demande un nouveau lien de récupération.');
        const {error} = await supabase.auth.updateUser({password});
        if (error) throw error;
        setSuccess('Ton mot de passe a été mis à jour.');
      } else {
        const {error} = await supabase.auth.signInWithPassword({email, password});
        if (error) throw error;
        await navigate({to: '/account'});
      }
    } catch (e) {setError(e instanceof Error ? (e.message === 'Invalid login credentials' ? 'Email ou mot de passe incorrect.' : e.message) : 'Une erreur est survenue.');}
    finally {setBusy(false);}
  }
  async function social(provider: 'google' | 'lovable') {
    setError(''); setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {redirect_uri: `${window.location.origin}/auth`});
      if (result.error) throw result.error;
      if (!result.redirected) await navigate({to: '/account'});
    } catch (e) {setError(e instanceof Error ? e.message : 'La connexion a échoué.');}
    finally {setBusy(false);}
  }
  return <div className="min-h-screen bg-background">
    <header className="page-width flex items-center justify-between py-6"><Brand/><Button variant="ghost" asChild><Link to="/">Retour au site <ArrowRight/></Link></Button></header>
    <main className="mx-auto w-full max-w-md px-6 py-10 sm:py-14">
      <div className="mb-7 flex size-12 items-center justify-center rounded-md bg-secondary/10 text-secondary"><LockKeyhole/></div>
      <p className="eyebrow mb-3">MON ESPACE ULB JOB</p><h1 className="text-3xl font-extrabold">{title}</h1>
      <p className="mt-3 mb-8 text-muted-foreground">{signup ? 'Ton prochain chapitre commence ici.' : mode === 'login' ? 'Tes opportunités, ton compte, ton avenir.' : 'Retrouve l’accès à ton espace personnel.'}</p>
      {success ? <div role="status" className="space-y-5 border-l-4 border-secondary bg-muted p-5"><CheckCircle2 className="text-secondary"/><p>{success}</p><Button asChild variant="outline"><Link to="/auth">Retour à la connexion</Link></Button>{mode === 'reset' && <Button asChild><Link to="/account">Mon compte</Link></Button>}</div> : <>
      {(mode === 'login' || signup) && <><div className="grid gap-3"><Button className="google-signin h-11" variant="outline" disabled={busy} onClick={() => void social('google')}><GoogleMark/>Continuer avec Google</Button><Button className="h-11" variant="outline" disabled={busy} onClick={() => void social('lovable')}><LovableMark/>Continuer avec Lovable</Button></div><div className="my-6 flex items-center gap-4 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border"/>ou avec ton email<span className="h-px flex-1 bg-border"/></div></>}
      <form className="grid gap-5" onSubmit={submit}>
        {mode !== 'reset' && <label className="grid gap-2 text-sm font-semibold" htmlFor="email">Adresse email<Input id="email" className="h-11" type="email" autoComplete="email" value={email} required onChange={e => setEmail(e.target.value)} placeholder="toi@exemple.com"/></label>}
        {mode !== 'forgot' && <><div><label className="text-sm font-semibold" htmlFor="password">Mot de passe</label><div className="relative mt-2"><Input id="password" className="h-11 pr-12" type={visible ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={signup || mode === 'reset' ? 8 : 1} required value={password} onChange={e => setPassword(e.target.value)}/><Button className="absolute right-1 top-1" variant="ghost" size="icon" type="button" aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} title={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff/> : <Eye/>}</Button></div></div>{(signup || mode === 'reset') && <label className="grid gap-2 text-sm font-semibold" htmlFor="confirm">Confirmer le mot de passe<Input id="confirm" className="h-11" type="password" autoComplete="new-password" required value={confirm} onChange={e => setConfirm(e.target.value)}/></label>}</>}
        {mode === 'login' && <Link className="text-sm text-secondary justify-self-end" to="/forgot-password">Mot de passe oublié ?</Link>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button className="h-11" disabled={busy || (mode === 'reset' && !recovery)} type="submit">{busy ? 'Un instant…' : signup ? 'Créer mon compte' : mode === 'forgot' ? 'Envoyer le lien' : mode === 'reset' ? 'Enregistrer le mot de passe' : 'Se connecter'}{mode === 'forgot' ? <Mail/> : <ArrowRight/>}</Button>
      </form>
      {mode === 'reset' && !recovery && <p role="alert" className="mt-4 text-sm text-destructive">Lien de récupération invalide. <Link to="/forgot-password" className="underline">Demander un nouveau lien</Link></p>}
      <p className="mt-7 text-center text-sm text-muted-foreground">{signup ? <>Déjà un compte ? <Link className="text-secondary font-semibold" to="/auth">Se connecter</Link></> : <>Pas encore de compte ? <Link className="text-secondary font-semibold" to="/signup">S’inscrire</Link></>}</p>
      </>}
      <p className="mt-8 text-center text-xs text-muted-foreground"><Link to="/terms">Conditions d’utilisation</Link> · <Link to="/privacy">Confidentialité</Link></p>
    </main>
  </div>;
}
