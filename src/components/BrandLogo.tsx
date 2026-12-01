"use client";

import React from "react";

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export function BrandLogo({ size = 38, className = "" }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="mindsnap-logo-bg"
          x1="0"
          y1="0"
          x2="512"
          y2="512"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#3730A3" />
          <stop offset="52%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx="116" fill="url(#mindsnap-logo-bg)" />
      <rect
        x="10"
        y="10"
        width="492"
        height="492"
        rx="106"
        stroke="white"
        strokeOpacity="0.22"
        strokeWidth="6"
      />
      <path
        d="M168 176 L256 244 L344 176 M256 244 L256 356"
        stroke="#FFFFFF"
        strokeWidth="26"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.94"
      />
      <circle cx="158" cy="168" r="36" fill="#FFFFFF" />
      <circle cx="158" cy="168" r="16" fill="#4F46E5" />
      <circle cx="354" cy="168" r="36" fill="#FFFFFF" />
      <circle cx="354" cy="168" r="16" fill="#10B981" />
      <circle cx="256" cy="364" r="34" fill="#FFFFFF" />
      <circle cx="256" cy="364" r="15" fill="#4338CA" />
      <path
        d="M270 198 L224 252 H258 L242 302 L292 246 H256 L270 198 Z"
        fill="#A7F3D0"
        stroke="#FFFFFF"
        strokeWidth="10"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function YouTubeIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="5" width="20" height="14" rx="4" />
      <polygon points="10 9 15 12 10 15 10 9" fill="currentColor" stroke="none" />
    </svg>
  );
}
