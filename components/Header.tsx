
import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="mb-8 text-center">
      <h1 className="text-4xl md:text-5xl font-extrabold text-gray-800 leading-tight">
        🎬 YouTube Video Creator
      </h1>
      <p className="mt-2 text-lg text-gray-600">
        Generate script, voiceover, and background music in minutes!
      </p>
    </header>
  );
};

export default Header;
