"use client";

import { useEffect, useState } from "react";

interface AuthImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fileId: string;
}

export function AuthImage({ fileId, className, ...props }: AuthImageProps) {
  const [src, setSrc] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setError(true);
      setLoading(false);
      return;
    }
    
    fetch(`http://localhost:3001/files/${fileId}/view`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => {
        if (!res.ok) throw new Error("Failed to load");
        return res.blob();
      })
      .then(blob => {
        const url = URL.createObjectURL(blob);
        setSrc(url);
        setLoading(false);
      })
      .catch(err => {
        console.error("Error loading auth image", err);
        setError(true);
        setLoading(false);
      });

    return () => {
      if (src) {
        URL.revokeObjectURL(src);
      }
    };
  }, [fileId]);

  if (loading) {
    return <div className={`w-full h-full bg-muted animate-pulse flex items-center justify-center ${className || ""}`}>
      <div className="w-8 h-8 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
    </div>;
  }

  if (error || !src) {
    return <div className={`w-full h-full bg-muted flex items-center justify-center ${className || ""}`}>
      <div className="text-primary/20 text-xs">Erro ao carregar</div>
    </div>;
  }

  return <img src={src} className={className} {...props} />;
}

