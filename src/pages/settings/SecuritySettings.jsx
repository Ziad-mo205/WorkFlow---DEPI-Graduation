import { useState } from "react";
import PasswordChecklist from "../../components/ui/PasswordChecklist";
import { FormError, PasswordField } from "../../components/ui/fields";
import { useAuth } from "../../context/AuthContext";
import useForm from "../../hooks/useForm";
import { btnPrimary } from "../../styles/ui";
import {
  differsFrom,
  letterAndNumber,
  matches,
  minLength,
  required,
} from "../../utils/validation";

const schema = {
  currentPassword: [required("Enter your current password.")],
  newPassword: [
    required("Choose a new password."),
    minLength(8, "Use at least 8 characters."),
    letterAndNumber(),
    differsFrom("currentPassword", "Your new password must be different."),
  ],
  confirmPassword: [
    required("Confirm your new password."),
    matches("newPassword", "Passwords do not match."),
  ],
};

const empty = { currentPassword: "", newPassword: "", confirmPassword: "" };

function SecuritySettings() {
  const { changePassword } = useAuth();
  const [done, setDone] = useState(false);
  const form = useForm({ initialValues: empty, schema });

  const submit = form.handleSubmit(({ currentPassword, newPassword }) => {
    const result = changePassword(currentPassword, newPassword);
    if (!result.ok) {
      form.setError(result.field ?? "form", result.error);
      return;
    }
    form.reset();
    setDone(true);
  });

  return (
    <form
      noValidate
      onSubmit={submit}
      onChange={() => setDone(false)}
      className="rounded-xl border border-gray-200 bg-base-100 p-5 shadow-sm sm:p-6"
    >
      <p className="text-sm text-gray-500">
        Change your password. Use one you don’t use anywhere else.
      </p>

      <div className="mt-5 max-w-md space-y-4">
        <FormError message={form.errors.form} />
        <PasswordField
          label="Current password"
          required
          autoComplete="current-password"
          {...form.field("currentPassword")}
        />
        <PasswordField
          label="New password"
          required
          autoComplete="new-password"
          hint={<PasswordChecklist value={form.values.newPassword} />}
          {...form.field("newPassword")}
        />
        <PasswordField
          label="Confirm new password"
          required
          autoComplete="new-password"
          {...form.field("confirmPassword")}
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button type="submit" className={`${btnPrimary} px-4 py-2.5`}>
          Change password
        </button>
        {done && (
          <p
            role="status"
            className="text-sm font-medium text-green-600 dark:text-green-400"
          >
            Password updated.
          </p>
        )}
      </div>
    </form>
  );
}

export default SecuritySettings;
