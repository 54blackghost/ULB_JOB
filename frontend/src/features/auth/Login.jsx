import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LockKeyhole, ArrowRight, Mail, CheckCircle2 } from 'lucide-react';
//import { supabase } from '@/integrations/supabase/client';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Brand } from '../../components/layout/Brand';
import { useAccount } from '../../features/auth/session';



function GoogleMark() { return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>; }
export const Login = ({ mode }) => {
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


  
  return (
    <div className="min-h-screen bg-background">
        <header className="page-width flex items-center justify-between py-6">
            <Brand/>
            <Button variant="ghost" asChild>
                <Link to="/">Retour au site <ArrowRight/></Link>
            </Button>
        </header>
        <main className="mx-auto w-full max-w-md px-6 py-10 sm:py-14">
            <div className="mb-7 flex size-12 items-center justify-center rounded-md bg-secondary/10 text-secondary">
                <LockKeyhole/>
            </div>
            <p className="eyebrow mb-3">MON ESPACE ULB JOB</p>
            <h1 className="text-3xl font-extrabold">Heureux de te retrouver.</h1>
            <p className="mt-3 mb-8 text-muted-foreground">Tes opportunités, ton compte, ton avenir.</p>

            <div className="grid gap-3">
                <Button className="google-signin h-11" variant="outline" disabled={busy} onClick={() => void social('google')}><GoogleMark/>Continuer avec Google</Button>
            </div>

             <div className="my-6 flex items-center gap-4 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border"/>ou avec ton email
                <span className="h-px flex-1 bg-border"/>
            </div>

            <form className="grid gap-5" >
                    <label className="grid gap-2 text-sm font-semibold" htmlFor="email">Adresse email
                       <Input id="email" className="h-11" type="email" autoComplete="email" value={email} required onChange={e => setEmail(e.target.value)} placeholder="email@exemple.com"/>
                    </label> 
                    <div className="relative mt-2">
                        <label className="text-sm font-semibold" htmlFor="password">Mot de passe</label>
                        <Input id="password" className="h-11 pr-12" type={visible ? 'text' : 'password'}   required value={password} onChange={e => setPassword(e.target.value)}/>
                         <Button className="absolute right-1 top-1" variant="ghost" size="icon" type="button" aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} title={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} onClick={() => setVisible(!visible)}>{visible ? <EyeOff/> : <Eye/>}</Button>
                    </div>

                    {mode === 'login' && <Link className="text-sm text-secondary justify-self-end" to="/forgot-password">Mot de passe oublié ?</Link>}
                    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                    <Button className="h-11" disabled={busy || (mode === 'reset' && !recovery)} type="submit">{busy ? 'Un instant…'  : mode === 'forgot' ? 'Envoyer le lien' : mode === 'reset' ? 'Enregistrer le mot de passe' : 'Se connecter'}{mode === 'forgot' ? <Mail/> : <ArrowRight/>}</Button>
            </form>
            
            {mode === 'reset' && !recovery && 
                <p role="alert" className="mt-4 text-sm text-destructive">Lien de récupération invalide. 
                    <Link to="/forgot-password" className="underline">Demander un nouveau lien</Link>
                </p>
            }
            <p className="mt-7 text-center text-sm text-muted-foreground">
                 <>Déjà un compte ? <Link className="text-secondary font-semibold" to="/login">Se connecter</Link></> 
                : <>Pas encore de compte ? <Link className="text-secondary font-semibold" to="/signup">S’inscrire</Link></>
                
            </p>
      
            <p className="mt-8 text-center text-xs text-muted-foreground">
                <Link to="/terms">Conditions d’utilisation</Link> · <Link to="/privacy">Confidentialité</Link>
            </p>
        
        </main>
    </div>
  );
}

export default Login;

