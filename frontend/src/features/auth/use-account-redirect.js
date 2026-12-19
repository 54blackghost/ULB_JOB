import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

/** Un membre déjà connecté quitte les pages de connexion et d'inscription. */
export const useAccountRedirect = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { user, ready } = useAuth();
  useEffect(() => {
    if (ready && user) navigate(state?.from ?? "/account", { replace: true });
  }, [user, ready, navigate, state]);
};
