import { useEffect, useState } from "react";
import { getMyProfilePhoto } from "../services/api";

export default function ProfileAvatar({ user, className = "h-16 w-16 text-2xl" }) {
  const [photo, setPhoto] = useState(null);
  useEffect(() => {
    let active = true, url;
    setPhoto(null);
    if (user?.has_profile_photo) getMyProfilePhoto().then((blob) => {
      if (!active) return;
      url = URL.createObjectURL(blob);setPhoto(url);
    }).catch(() => {});
    return () => { active = false;if (url) URL.revokeObjectURL(url); };
  }, [user?.id, user?.has_profile_photo, user?.profile_photo_version]);
  return <span className={`grid shrink-0 place-items-center overflow-hidden rounded-lg bg-white/10 font-bold ring-1 ring-white/15 ${className}`}>{photo ? <img src={photo} alt="Profile photo" className="h-full w-full object-cover" /> : user?.name?.[0]?.toUpperCase() || "U"}</span>;
}
