import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";

export const PasswordField = ({
  value,
  onChange,
  newPassword = false,
}) => {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label className="text-sm font-semibold" htmlFor="password">
        Mot de passe
      </label>
      <div className="relative mt-2">
        <Input
          id="password"
          className="h-11 pr-12"
          type={visible ? "text" : "password"}
          autoComplete={newPassword ? "new-password" : "current-password"}
          minLength={newPassword ? 8 : 1}
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <Button
          className="absolute right-1 top-1"
          variant="ghost"
          size="icon"
          type="button"
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          title={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </Button>
      </div>
    </div>
  );
}

export default PasswordField;