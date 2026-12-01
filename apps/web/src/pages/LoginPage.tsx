import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { credentialsSchema, type Credentials } from '@utka/shared';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ApiError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useSignIn } from '@/features/auth/useAuth';

const MESSAGES: Record<number, string> = {
  401: 'Неверное имя или пароль.',
  409: 'Это имя уже занято.',
  429: 'Слишком много попыток. Подождите минуту.',
};

export function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const signIn = useSignIn(mode);
  const navigate = useNavigate();
  const { register, handleSubmit, formState } = useForm<Credentials>({
    resolver: zodResolver(credentialsSchema),
    defaultValues: { username: '', password: '' },
  });
  const { errors } = formState;
  const submitLabel = mode === 'login' ? 'Войти' : 'Зарегистрироваться';

  const submit = handleSubmit((values) =>
    signIn.mutate(values, { onSuccess: () => void navigate({ to: '/' }) }),
  );

  const field = (name: keyof Credentials, label: string, type: string, autoComplete: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
        className="h-12"
        {...register(name)}
      />
      {errors[name] && (
        <p id={`${name}-error`} className="text-sm text-destructive">
          {errors[name].message}
        </p>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-md space-y-6 px-5 py-12">
      <h1 className="text-5xl font-black tracking-[-0.03em] md:text-6xl">{mode === 'login' ? 'Вход' : 'Регистрация'}</h1>
      <form onSubmit={(e) => void submit(e)} noValidate className="space-y-4">
        {field('username', 'Имя пользователя', 'text', 'username')}
        {field('password', 'Пароль', 'password', mode === 'login' ? 'current-password' : 'new-password')}
        {signIn.isError && (
          <p role="alert" className="text-sm text-destructive">
            {(signIn.error instanceof ApiError && MESSAGES[signIn.error.status]) ||
              'Не получилось. Попробуйте ещё раз.'}
          </p>
        )}
        <Button type="submit" size="lg" className="h-14 w-full text-lg" disabled={signIn.isPending}>
          {submitLabel}
        </Button>
      </form>
      <Button
        variant="link"
        className="px-0 text-foreground underline"
        onClick={() => {
          setMode(mode === 'login' ? 'register' : 'login');
          signIn.reset();
        }}
      >
        {mode === 'login' ? 'Нет аккаунта? Зарегистрироваться' : 'Уже есть аккаунт? Войти'}
      </Button>
    </div>
  );
}
