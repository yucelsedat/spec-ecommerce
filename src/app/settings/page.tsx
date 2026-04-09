"use client";

import { useState, useEffect } from "react";

interface NotificationPrefs {
  emailNotifications: boolean;
  orderUpdates: boolean;
  promotionalEmails: boolean;
}

const STORAGE_KEY = "notification-prefs";

const defaults: NotificationPrefs = {
  emailNotifications: true,
  orderUpdates: true,
  promotionalEmails: false,
};

function Toggle({
  id,
  checked,
  onChange,
  label,
  description,
}: {
  id: string;
  checked: boolean;
  onChange: (val: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <div className="flex items-center justify-between py-3">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-gray-900">{label}</label>
        <p className="text-xs text-gray-500">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
          checked ? "bg-blue-600" : "bg-gray-200"
        }`}
      >
        <span
          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const [prefs, setPrefs] = useState<NotificationPrefs>(defaults);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setPrefs(JSON.parse(stored) as NotificationPrefs);
    } catch {
      // ignore
    }
  }, []);

  function updatePref(key: keyof NotificationPrefs, value: boolean) {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      return next;
    });
  }

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-2xl font-bold text-gray-900">Settings</h1>

      <section className="mt-6 rounded-lg border border-gray-200 bg-white p-6">
        <h2 className="text-base font-semibold text-gray-800">Notification Preferences</h2>
        <p className="mt-1 text-xs text-gray-500">
          Preferences are saved locally in your browser.
        </p>

        <div className="mt-4 divide-y divide-gray-100">
          <Toggle
            id="emailNotifications"
            checked={prefs.emailNotifications}
            onChange={(v) => updatePref("emailNotifications", v)}
            label="Email Notifications"
            description="Receive important account notifications via email."
          />
          <Toggle
            id="orderUpdates"
            checked={prefs.orderUpdates}
            onChange={(v) => updatePref("orderUpdates", v)}
            label="Order Updates"
            description="Get notified when your order status changes."
          />
          <Toggle
            id="promotionalEmails"
            checked={prefs.promotionalEmails}
            onChange={(v) => updatePref("promotionalEmails", v)}
            label="Promotional Emails"
            description="Receive deals, discounts and product recommendations."
          />
        </div>

        {saved && (
          <p className="mt-3 text-xs text-green-600" role="status">Preferences saved.</p>
        )}
      </section>
    </div>
  );
}
