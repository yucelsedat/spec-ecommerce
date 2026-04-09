import { cookies } from "next/headers";
import { getIronSession } from "iron-session";
import { sessionOptions } from "@/lib/session";
import type { AppSession } from "@/lib/session";
import { getMe } from "@/services/user.service";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { PasswordForm } from "@/components/profile/PasswordForm";

export default async function ProfilePage() {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  const profile = await getMe(session.user!.id);

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>

      <section className="mt-6 rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-base font-semibold text-gray-800">Profile Information</h2>
        <ProfileForm
          initialData={{
            email: profile.email,
            firstName: profile.firstName,
            lastName: profile.lastName,
          }}
        />
      </section>

      <section className="mt-6 rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="mb-4 text-base font-semibold text-gray-800">Change Password</h2>
        <PasswordForm />
      </section>
    </div>
  );
}
