
"use client";

import { useEffect } from "react";

type UserSessionSyncProps = {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
};

export default function UserSessionSync({
  id,
  name,
  email,
  phone,
  address,
}: UserSessionSyncProps) {
  useEffect(() => {
    try {
      localStorage.setItem(
        "spatial_user",
        JSON.stringify({
          id,
          name,
          email,
          phone,
          address,
        }),
      );
    } catch (error) {
      console.error("User session sync failed:", error);
    }
  }, [id, name, email, phone, address]);

  return null;
}
