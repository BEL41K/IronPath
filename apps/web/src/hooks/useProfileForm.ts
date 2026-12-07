import { useMutation } from '@apollo/client/react';
import { useState } from 'react';
import { toast } from 'sonner';
import { UpdateProfileMutation } from '@/api/auth';
import type { FitnessGoal, UserFieldsFragment } from '@/generated/graphql';
import { errorMessage } from '@/lib/errors';
import { parseDecimal } from '@/lib/format';
import { useAuth } from './auth-context';

interface ProfileDraft {
  displayName: string;
  heightCm: string;
  weightKg: string;
  goal: FitnessGoal | '';
}

function fromUser(user: UserFieldsFragment): ProfileDraft {
  return {
    displayName: user.displayName,
    heightCm: user.heightCm == null ? '' : String(user.heightCm),
    weightKg: user.weightKg == null ? '' : String(user.weightKg).replace('.', ','),
    goal: user.goal ?? '',
  };
}

/** Controller of /profile (ФТ-02): edit name, height, weight, goal; sign out. */
export function useProfileForm() {
  const { user, signOut } = useAuth();
  const [edited, setEdited] = useState<ProfileDraft | null>(null);
  const draft = edited ?? (user ? fromUser(user) : null);
  const [error, setError] = useState<string | null>(null);
  const [mutate, { loading }] = useMutation(UpdateProfileMutation);

  function change(patch: Partial<ProfileDraft>) {
    if (!draft) return;
    setError(null);
    setEdited({ ...draft, ...patch });
  }

  async function save() {
    if (!draft) return;
    const displayName = draft.displayName.trim();
    if (!displayName) return setError('Имя не может быть пустым');
    const height = draft.heightCm.trim() === '' ? null : parseDecimal(draft.heightCm);
    if (height !== null && (!Number.isInteger(height) || height < 100 || height > 250))
      return setError('Рост — целое число от 100 до 250 см');
    const weight = draft.weightKg.trim() === '' ? null : parseDecimal(draft.weightKg);
    if (weight !== null && (weight < 30 || weight > 300)) return setError('Вес — от 30 до 300 кг');
    try {
      // The cache entry of User:{id} is updated from the response, so the shell re-renders too.
      await mutate({
        variables: {
          input: {
            displayName,
            heightCm: height,
            weightKg: weight,
            goal: draft.goal || null,
          },
        },
      });
      setEdited(null);
      toast.success('Профиль сохранён');
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return {
    user,
    draft,
    dirty: edited !== null,
    error,
    saving: loading,
    change,
    save,
    signOut,
  };
}
