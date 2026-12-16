'use client';

import { useState, useEffect } from 'react';
import { FaTruck, FaTag } from 'react-icons/fa';

/**
 * AnnouncementBar Component
 * 
 * Displays rotating promotional announcements with icons.
 * Automatically cycles through announcements every 4 seconds.
 * 
 * Announcements avoid unverified delivery and discount guarantees.
 */
export default function AnnouncementBar() {
  const [activeIndex, setActiveIndex] = useState(0);

  const announcements = buildAnnouncements();

  // Auto-rotate announcements every 4 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % announcements.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [announcements.length]);

  return (
    <div className="bg-gradient-to-r from-brand-teal to-brand-teal text-white py-2 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-center gap-2 text-sm font-medium">
          {announcements[activeIndex].icon}
          <span className="animate-fadeIn">{announcements[activeIndex].text}</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Build safe announcements without unverified guarantees.
 */
function buildAnnouncements() {
  return [
    { 
      icon: <FaTruck className="text-lg" />, 
      text: 'Delivery availability and charges depend on your location'
    },
    { 
      icon: <FaTag className="text-lg" />, 
      text: 'Ask about discounts on selected reagent products'
    },
  ];
}
