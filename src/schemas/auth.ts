/**
 * Schema validate form bằng zod. Nhận hàm `t` để thông báo lỗi theo ngôn ngữ hiện tại.
 * Backend nên validate lại đúng các quy tắc này — đừng chỉ tin frontend.
 */
import type { TFunction } from 'i18next';
import { z } from 'zod';

/** Số di động VN: 0xxxxxxxxx hoặc +84xxxxxxxxx (đầu số 3, 5, 7, 8, 9) */
const VN_PHONE_REGEX = /^(0|\+84)(3|5|7|8|9)\d{8}$/;

/** "Vui lòng nhập email" / "Please enter your email" */
const required = (t: TFunction, field: 'email' | 'password' | 'fullName' | 'phone') =>
  t('auth.validation.required', { field: t(`auth.fields.${field}`).toLowerCase() });

const emailField = (t: TFunction) =>
  z
    .string()
    .trim()
    .min(1, required(t, 'email'))
    .pipe(z.email(t('auth.validation.email')));

export const createLoginSchema = (t: TFunction) =>
  z.object({
    email: emailField(t),
    password: z.string().min(1, required(t, 'password')),
    remember: z.boolean(),
  });

export const createRegisterSchema = (t: TFunction) =>
  z
    .object({
      fullName: z.string().trim().min(1, required(t, 'fullName')).min(2, t('auth.validation.fullNameMin')),
      email: emailField(t),
      phone: z
        .string()
        .trim()
        .min(1, required(t, 'phone'))
        // Cho phép người dùng gõ "0912 345 678" hoặc "0912.345.678" => chuẩn hoá thành "0912345678"
        .transform((v) => v.replace(/[\s.-]/g, ''))
        .pipe(z.string().regex(VN_PHONE_REGEX, t('auth.validation.phone'))),
      password: z
        .string()
        .min(8, t('auth.validation.passwordMin'))
        .regex(/(?=.*[A-Za-z])(?=.*\d)/, t('auth.validation.passwordStrength')),
      confirmPassword: z.string(),
      agree: z.boolean().refine((v) => v, t('auth.validation.agree')),
    })
    .refine((data) => data.password === data.confirmPassword, {
      error: t('auth.validation.passwordMatch'),
      path: ['confirmPassword'],
    });

export const createEmailSchema = (t: TFunction) => z.object({ email: emailField(t) });

export type LoginFormValues = z.infer<ReturnType<typeof createLoginSchema>>;
export type RegisterFormInput = z.input<ReturnType<typeof createRegisterSchema>>;
export type RegisterFormValues = z.output<ReturnType<typeof createRegisterSchema>>;
export type EmailFormValues = z.infer<ReturnType<typeof createEmailSchema>>;
