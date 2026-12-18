import { createContext,  useContext,  useEffect, useState } from 'react';
import { supabase } from '../lib/supabase-client';



const AuthContext = createContext(undefined);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);

    useEffect(() =>{
        supabase.auth.getSession().then(({ data: {session}})=> {
            setUser(session?.user ?? null);
        });


        const { data: listener} = supabase.auth.onAuthStateChange((_, session)=>{
            setUser(session?.user ?? null);
        });

        return () =>{
            listener.subscription.unsubscribe();
        };
    },[]);




    const signInWithGoogle = async () => {
        const { user, error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
        });
        if (user) {
            setUser(user);
        }
    };

    const signOut = async () => {
        const { error } = await supabase.auth.signOut();
        if (error) {
            console.error('Error signing out:', error);
        } else {
            setUser(null);
        }
    };

    return (
        <AuthContext.Provider value={{ user, signInWithGoogle, signOut }}>
            {children}
        </AuthContext.Provider>
    );
};


export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthContextProvider');
    }
    return context;
};


