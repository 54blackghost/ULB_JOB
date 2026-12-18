import { useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/button";
import { GoogleMark } from "./google-mark";
import { useAuth } from "../../context/AuthContext";

export const SocialSignin = () => {

      const { user, signInWithGoogle, signOut } = useAuth();

      const displayName = user?.user_metadata.user_name || user?.email;
  return (
    <>
     {/* Desktop Auth */}
        <div className='hidden md:flex items-center'>
          {user ? (
            <div className='flex items-center space-x-4'>
              {user.user_metadata?.avatar_url && (
                <img 
                src={user.user_metadata.avatar_url} 
                alt='User Avatar'
                className='w-8 h-8 rounded-full object-cover'
                />
              )}
              <span className='text-gray-300'>{displayName}</span>
              <Button onClick={signOut} className='bg-red-500 px-3 py-1 rounded'>Sign Out</Button>
            </div>

          ): (
              <Button onClick={signInWithGoogle} className='bg-blue-500 px-3 py-1 rounded'>
                <GoogleMark />
                Continuer avec Google
              </Button>
          )}
          
        </div>
     
      <div className="my-6 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        ou avec ton email
        <span className="h-px flex-1 bg-border" />
      </div>
    </>
  );
}

export default SocialSignin;