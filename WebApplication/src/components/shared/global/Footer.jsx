import React from 'react';
import { useTranslation } from 'react-i18next';
import footerGrass from '@/components/assets/background/footer_grass.png';

const Footer = () => {
  const { t } = useTranslation();

  return (
      <footer id="site-footer" className="relative w-full mt-12">

        {/* IMAGE LAYER (Background)*/}
        <img
            src={footerGrass}
            alt=""
            className="fixed bottom-0 left-0 right-0 w-full h-auto min-h-[160px] object-cover object-bottom z-0 pointer-events-none"
        />

        {/* FOOTER LAYER */}
        <div className="relative z-10 pb-16">
          <div className="w-full max-w-7xl mx-auto px-6">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">

              <p className="text-white text-sm font-bold drop-shadow-md text-center">
                {t('footer.copyright')}
              </p>

            </div>
          </div>
        </div>
      </footer>
  );
};

export default Footer;