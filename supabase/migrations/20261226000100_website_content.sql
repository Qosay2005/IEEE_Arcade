-- Extend the existing settings record without replacing saved preferences.
update public.settings
set value = '{"eventName":"NEXTGEN ENGINEERS","homepageTitle":"ITRIPLE ARCADE","homepageSubtitle":"PLAY. THINK. WIN.","description":"اختبر سرعة تفكيرك وذاكرتك، واختر تحدّيك الأول لتبدأ المغامرة.","callToAction":"ابدأ اللعب","footerText":"جمعية علوم الحاسوب · IEEE","contact":"","socialUrl":"","registrationEnabled":true,"maintenanceMode":false,"profileVisible":true}'::jsonb || value,
    updated_at = now()
where key = 'arcade';

