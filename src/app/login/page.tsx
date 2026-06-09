import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const { redirectTo } = await searchParams;

  return (
    <div className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-16">
      <div className="w-full max-w-sm rounded-xl border border-zinc-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <h1 className="text-xl font-bold text-zinc-900">Sate Satori</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Masuk dengan akun yang diberikan oleh Admin Pusat / Kepala Toko
          </p>
        </div>
        <LoginForm redirectTo={redirectTo ?? ""} />
      </div>
    </div>
  );
}
