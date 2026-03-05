import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { IconDeviceGamepad2, IconMenu2, IconDownload } from '@tabler/icons-react';
import plaiTitle from '../../assets/branding/plai_orange.png';
import plaiIcon from '../../assets/branding/plai_outline.png';

const PageHeader = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, i18n } = useTranslation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const menuRef = useRef(null);

  const changeLanguage = (lang) => {
    i18n.changeLanguage(lang);
    localStorage.setItem('language', lang);
  };

  const closeMenu = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsMenuOpen(false);
      setIsClosing(false);
    }, 200);
  };

  const toggleMenu = () => {
    if (isMenuOpen) {
      closeMenu();
    } else {
      setIsMenuOpen(true);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        if (isMenuOpen) closeMenu();
      }
    };

    const handleOpenMenu = () => {
      if (!isMenuOpen) setIsMenuOpen(true);
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('open-main-menu', handleOpenMenu);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('open-main-menu', handleOpenMenu);
    };
  }, [isMenuOpen]);

  const isGamesActive = location.pathname === '/games';

  return (
      <header className="fixed top-0 left-0 right-0 z-40 backdrop-blur-2xl ">
        <style>
          {`
          @keyframes menu-slide-in {
            from { opacity: 0; transform: translateY(-10px); }
            to { opacity: 1; transform: translateY(0); }
          }
          @keyframes menu-slide-out {
            from { opacity: 1; transform: translateY(0); }
            to { opacity: 0; transform: translateY(-10px); }
          }
        `}
        </style>
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <button onClick={() => navigate('/')} className="hover:opacity-80 transition-opacity flex items-center gap-3">
            <img src={plaiIcon} alt="PLAI Logo" className="h-9 w-9" />
            <img src={plaiTitle} alt="PLAI" className="h-9" />
          </button>

          <div className="flex items-center gap-2">
            <button
                onClick={() => navigate('/games')}
                className={`p-2 transition-colors ${isGamesActive ? 'text-orange-500/60' : 'text-zinc-700'}`}
                aria-label="Browse Games"
            >
              <IconDeviceGamepad2 size={24} stroke={1.5} />
            </button>

            <div className="relative" ref={menuRef}>
              <button
                  onClick={toggleMenu}
                  className={`p-2 transition-colors ${isMenuOpen ? 'text-orange-500/60' : 'text-zinc-700'}`}
                  aria-label="Menu"
              >
                <IconMenu2 size={24} stroke={1.5} />
              </button>

              {(isMenuOpen || isClosing) && (
                  <div
                      className="absolute right-0 top-full mt-2 w-56 bg-sky-50 border rounded-xl shadow-xl py-1 flex flex-col"
                      style={{
                        animation: `${isClosing ? 'menu-slide-out' : 'menu-slide-in'} 0.2s ease-out forwards`
                      }}
                  >
                    <a
                        href="/downloads/template/Template_Deutsch_Druckvorlage.pdf"
                        download
                        className="w-full text-left px-4 py-3 text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors flex items-center gap-3"
                        onClick={closeMenu}
                    >
                      <IconDownload size={20} stroke={1.5} />
                      <span className="text-sm font-medium">{t('header.downloadTemplate')}</span>
                    </a>

                    <div className="h-px bg-slate-200 my-1 mx-2" />

                    <div className="px-4 py-2 flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">{t('header.language')}</span>
                      <div className="flex bg-slate-100 rounded-lg p-1">
                        <button
                            onClick={() => changeLanguage('en')}
                            className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${i18n.language === 'en' ? 'bg-orange-500 text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'}`}
                        >
                          EN
                        </button>
                        <button
                            onClick={() => changeLanguage('de')}
                            className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${i18n.language === 'de' ? 'bg-orange-500 text-white shadow-sm' : 'text-slate-600 hover:text-slate-800'}`}
                        >
                          DE
                        </button>
                      </div>
                    </div>
                  </div>
              )}
            </div>
          </div>
        </div>
      </header>
  );
};

export default PageHeader;
