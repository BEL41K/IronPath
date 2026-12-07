import { CombinedGraphQLErrors, ServerError } from '@apollo/client';

/** extensions.code values produced by the subgraphs and the gateway (packages/shared/src/errors.ts). */
export type ApiErrorCode = 'BAD_USER_INPUT' | 'UNAUTHENTICATED' | 'FORBIDDEN' | 'NOT_FOUND' | 'CONFLICT';

export function errorCode(error: unknown): ApiErrorCode | 'NETWORK' | 'UNKNOWN' {
  if (CombinedGraphQLErrors.is(error)) {
    const code = error.errors.find((e) => typeof e.extensions?.code === 'string')?.extensions?.code;
    if (typeof code === 'string') return code as ApiErrorCode;
    return 'UNKNOWN';
  }
  if (ServerError.is(error)) return error.statusCode === 401 ? 'UNAUTHENTICATED' : 'NETWORK';
  if (error instanceof TypeError) return 'NETWORK';
  return 'UNKNOWN';
}

function rawMessage(error: unknown): string {
  if (CombinedGraphQLErrors.is(error)) return error.errors.map((e) => e.message).join('; ');
  return error instanceof Error ? error.message : '';
}

/** Known server messages (English, from the subgraphs) mapped to UI text. */
const KNOWN_MESSAGES: [RegExp, string][] = [
  [/Invalid email or password/i, 'Неверный email или пароль'],
  [/Email is already registered/i, 'Пользователь с таким email уже зарегистрирован'],
  [/Invalid email/i, 'Некорректный email'],
  [/at least 8 characters/i, 'Пароль должен быть не короче 8 символов'],
  [/already have an active workout/i, 'У вас уже есть активная тренировка'],
  [/changed concurrently/i, 'Тренировка изменилась на другом устройстве — данные обновлены'],
  [/Exercise is already in the workout/i, 'Это упражнение уже есть в тренировке'],
  [/Workout is already completed/i, 'Тренировка уже завершена'],
  [/already been started/i, 'Эта запланированная тренировка уже начата'],
  [/must not be in the future/i, 'Дата тренировки не может быть в будущем'],
  [/Invalid or expired token/i, 'Сессия истекла, войдите снова'],
];

const BY_CODE: Record<string, string> = {
  BAD_USER_INPUT: 'Проверьте введённые данные',
  UNAUTHENTICATED: 'Нужно войти в аккаунт',
  FORBIDDEN: 'Недостаточно прав',
  NOT_FOUND: 'Не найдено',
  CONFLICT: 'Конфликт данных, обновите страницу',
  NETWORK: 'Нет связи с сервером, попробуйте ещё раз',
  UNKNOWN: 'Что-то пошло не так',
};

/** Human-readable Russian message for any error thrown by Apollo Client. */
export function errorMessage(error: unknown): string {
  const raw = rawMessage(error);
  for (const [pattern, text] of KNOWN_MESSAGES) if (pattern.test(raw)) return text;
  return BY_CODE[errorCode(error)] ?? BY_CODE.UNKNOWN;
}
