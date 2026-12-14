import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAccount } from "./session";

export const useAccountRedirect = () => {
  const navigate = useNavigate();
  const { user, ready } = useAccount();
  useEffect(() => {
    if (ready && user) void navigate({ to: "/account", replace: true });
  }, [user, ready, navigate]);
}