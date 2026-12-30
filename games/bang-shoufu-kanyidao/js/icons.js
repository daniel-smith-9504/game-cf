/* Crisp glossy 3D-style inline SVG illustrations for all 24 shop items */
(function () {
  window.GameIcons = {
    lemonade: `
      <svg viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <ellipse cx="40" cy="70" rx="21" ry="4.5" fill="#65A30D" fill-opacity="0.24"/>
        <rect x="44" y="9" width="5" height="24" rx="2.5" transform="rotate(14 44 9)" fill="#EF4444"/>
        <path d="M23 28H57L52 66.5C51.7 68.5 50.1 70 48 70H32C29.9 70 28.3 68.5 28 66.5L23 28Z" fill="url(#g_lem)" stroke="#FFFFFF" stroke-width="2"/>
        <circle cx="39" cy="49" r="9.5" fill="#FACC15" stroke="#FEF9C3" stroke-width="2"/>
        <circle cx="39" cy="49" r="2.2" fill="#FEF9C3"/>
        <rect x="29" y="34" width="7" height="7" rx="2" fill="#FFFFFF" fill-opacity="0.76" transform="rotate(-12 29 34)"/>
        <rect x="44" y="35" width="6.5" height="6.5" rx="2" fill="#FFFFFF" fill-opacity="0.65" transform="rotate(15 44 35)"/>
        <rect x="20" y="24" width="40" height="6" rx="3" fill="#FFFFFF"/>
        <defs><linearGradient id="g_lem" x1="40" y1="28" x2="40" y2="70" gradientUnits="userSpaceOnUse"><stop stop-color="#FEF08A"/><stop offset="1" stop-color="#F59E0B"/></linearGradient></defs>
      </svg>`,
    kfc: `
      <svg viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <ellipse cx="40" cy="70" rx="24" ry="5" fill="#D9A86C" fill-opacity="0.34"/>
        <circle cx="29" cy="30" r="10" fill="url(#g_chk1)"/>
        <circle cx="51" cy="29" r="10" fill="url(#g_chk1)"/>
        <circle cx="40" cy="23" r="12" fill="url(#g_chk2)"/>
        <circle cx="36" cy="19" r="3" fill="#FDE68A" fill-opacity="0.7"/>
        <path d="M19 36H61L54 66.5C53.6 68.6 51.8 70 49.7 70H30.3C28.2 70 26.4 68.6 26 66.5L19 36Z" fill="#FFFFFF"/>
        <path d="M27 36H34L32 70H30.3C28.2 70 26.4 68.6 26 66.5L27 36Z" fill="#EF4444"/>
        <path d="M40 36H47L45.5 70H40V36Z" fill="#EF4444"/>
        <path d="M53 36H58.5L54 66.5C53.7 68 52.8 69.1 51.6 69.6L53 36Z" fill="#EF4444"/>
        <rect x="17" y="33" width="46" height="6" rx="3" fill="#DC2626"/>
        <defs>
          <linearGradient id="g_chk1" x1="20" y1="18" x2="60" y2="42" gradientUnits="userSpaceOnUse"><stop stop-color="#F59E0B"/><stop offset="1" stop-color="#B45309"/></linearGradient>
          <linearGradient id="g_chk2" x1="28" y1="11" x2="52" y2="35" gradientUnits="userSpaceOnUse"><stop stop-color="#FBBF24"/><stop offset="1" stop-color="#D97706"/></linearGradient>
        </defs>
      </svg>`,
    scratch: `
      <svg viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <ellipse cx="40" cy="68" rx="25" ry="4.5" fill="#B91C1C" fill-opacity="0.22"/>
        <rect x="15" y="20" width="42" height="44" rx="7" transform="rotate(-8 15 20)" fill="#F97316"/>
        <rect x="24" y="18" width="42" height="44" rx="7" transform="rotate(6 24 18)" fill="url(#g_scr)" stroke="#FDE68A" stroke-width="2"/>
        <rect x="30" y="36" width="28" height="16" rx="4" transform="rotate(6 30 36)" fill="#E2E8F0"/>
        <path d="M35 41L52 46M37 46L49 42" stroke="#94A3B8" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="56" cy="54" r="10" fill="url(#g_coin)" stroke="#FEF08A" stroke-width="1.8"/>
        <text x="56" y="58" text-anchor="middle" font-size="12" font-weight="900" fill="#92400E">¥</text>
        <defs>
          <linearGradient id="g_scr" x1="24" y1="18" x2="66" y2="62" gradientUnits="userSpaceOnUse"><stop stop-color="#EF4444"/><stop offset="1" stop-color="#B91C1C"/></linearGradient>
          <linearGradient id="g_coin" x1="46" y1="44" x2="66" y2="64" gradientUnits="userSpaceOnUse"><stop stop-color="#FDE047"/><stop offset="1" stop-color="#D97706"/></linearGradient>
        </defs>
      </svg>`,
    gpu: `
      <svg viewBox="0 0 88 64" fill="none" aria-hidden="true">
        <ellipse cx="44" cy="56" rx="34" ry="4.5" fill="#0F172A" fill-opacity="0.22"/>
        <rect x="8" y="16" width="72" height="32" rx="7" fill="url(#g_gpu)" stroke="#475569" stroke-width="1.5"/>
        <rect x="8" y="16" width="72" height="5" rx="2.5" fill="#22C55E"/>
        <circle cx="28" cy="34" r="10.5" fill="#0F172A" stroke="#94A3B8" stroke-width="1.6"/>
        <circle cx="28" cy="34" r="3" fill="#22C55E"/>
        <circle cx="60" cy="34" r="10.5" fill="#0F172A" stroke="#94A3B8" stroke-width="1.6"/>
        <circle cx="60" cy="34" r="3" fill="#22C55E"/>
        <rect x="20" y="48" width="24" height="4" rx="1.5" fill="#FACC15"/>
        <defs><linearGradient id="g_gpu" x1="8" y1="16" x2="80" y2="48" gradientUnits="userSpaceOnUse"><stop stop-color="#334155"/><stop offset="1" stop-color="#0F172A"/></linearGradient></defs>
      </svg>`,
    governor: `
      <svg viewBox="0 0 80 76" fill="none" aria-hidden="true">
        <ellipse cx="40" cy="67" rx="24" ry="4.5" fill="#EC4899" fill-opacity="0.22"/>
        <path d="M25 27L31 15L40 22L49 15L55 27H25Z" fill="url(#g_crn)"/>
        <circle cx="31" cy="14" r="2.2" fill="#FDE047"/>
        <circle cx="40" cy="20" r="2.2" fill="#FB7185"/>
        <circle cx="49" cy="14" r="2.2" fill="#38BDF8"/>
        <rect x="19" y="34" width="42" height="31" rx="7" fill="url(#g_box)"/>
        <rect x="16" y="28" width="48" height="10" rx="4" fill="#FB7299"/>
        <rect x="35.5" y="28" width="9" height="37" fill="#FDE047"/>
        <circle cx="24" cy="48" r="2.2" fill="#FFFFFF" fill-opacity="0.85"/>
        <circle cx="56" cy="48" r="2.2" fill="#FFFFFF" fill-opacity="0.85"/>
        <defs>
          <linearGradient id="g_crn" x1="25" y1="15" x2="55" y2="27" gradientUnits="userSpaceOnUse"><stop stop-color="#FDE047"/><stop offset="1" stop-color="#F59E0B"/></linearGradient>
          <linearGradient id="g_box" x1="19" y1="34" x2="61" y2="65" gradientUnits="userSpaceOnUse"><stop stop-color="#38BDF8"/><stop offset="1" stop-color="#2563EB"/></linearGradient>
        </defs>
      </svg>`,
    milktea_shop: `
      <svg viewBox="0 0 84 78" fill="none" aria-hidden="true">
        <ellipse cx="42" cy="70" rx="30" ry="4.5" fill="#B45309" fill-opacity="0.22"/>
        <rect x="16" y="32" width="52" height="36" rx="5" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5"/>
        <path d="M12 32L18 17H66L72 32H12Z" fill="#FF6B3D"/>
        <rect x="22" y="17" width="10" height="15" fill="#FFF7ED"/>
        <rect x="42" y="17" width="10" height="15" fill="#FFF7ED"/>
        <rect x="59" y="17" width="7" height="15" fill="#FFF7ED"/>
        <rect x="22" y="40" width="20" height="16" rx="3" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.5"/>
        <rect x="47" y="40" width="15" height="28" rx="3" fill="#38BDF8"/>
        <circle cx="58" cy="54" r="1.5" fill="#FFFFFF"/>
        <rect x="14" y="65" width="56" height="4" rx="2" fill="#CBD5E1"/>
      </svg>`,
    cybertruck: `
      <svg viewBox="0 0 116 62" fill="none" aria-hidden="true">
        <ellipse cx="58" cy="54" rx="44" ry="5" fill="#334155" fill-opacity="0.22"/>
        <polygon points="8,39 42,15 108,31 106,45 10,45" fill="url(#g_cyb)"/>
        <polygon points="8,39 42,15 45,28 12,37" fill="#CBD5E1"/>
        <polygon points="42,15 75,23 73,30 43,28" fill="#0F172A"/>
        <polygon points="10,39 106,37 106,45 10,45" fill="#64748B"/>
        <rect x="7" y="37" width="8" height="2.6" rx="1.3" fill="#38BDF8"/>
        <rect x="102" y="32" width="6" height="2.2" rx="1.1" fill="#EF4444"/>
        <circle cx="29" cy="46" r="9.5" fill="#0F172A"/><circle cx="29" cy="46" r="4.3" fill="#475569"/>
        <circle cx="87" cy="46" r="9.5" fill="#0F172A"/><circle cx="87" cy="46" r="4.3" fill="#475569"/>
        <defs><linearGradient id="g_cyb" x1="8" y1="16" x2="108" y2="46" gradientUnits="userSpaceOnUse"><stop stop-color="#E2E8F0"/><stop offset="0.5" stop-color="#94A3B8"/><stop offset="1" stop-color="#CBD5E1"/></linearGradient></defs>
      </svg>`,
    hypercar: `
      <svg viewBox="0 0 112 60" fill="none" aria-hidden="true">
        <ellipse cx="56" cy="52" rx="44" ry="4.5" fill="#B45309" fill-opacity="0.24"/>
        <path d="M10 38C14 29 28 24 38 22L49 14H72L85 24C95 26 102 31 103 38L101 44H12L10 38Z" fill="url(#g_hyp)"/>
        <path d="M40 22L50 15.5H70L80 23H40V22Z" fill="#0F172A"/>
        <circle cx="30" cy="43" r="9" fill="#111827"/><circle cx="30" cy="43" r="4.2" fill="#FDE047"/>
        <circle cx="84" cy="43" r="9" fill="#111827"/><circle cx="84" cy="43" r="4.2" fill="#FDE047"/>
        <rect x="94" y="32" width="8" height="3" rx="1.5" fill="#FEF9C3"/>
        <defs><linearGradient id="g_hyp" x1="10" y1="14" x2="103" y2="44" gradientUnits="userSpaceOnUse"><stop stop-color="#FDE047"/><stop offset="0.55" stop-color="#F59E0B"/><stop offset="1" stop-color="#B45309"/></linearGradient></defs>
      </svg>`,
    jet: `
      <svg viewBox="0 0 100 68" fill="none" aria-hidden="true">
        <ellipse cx="50" cy="60" rx="34" ry="4" fill="#0369A1" fill-opacity="0.18"/>
        <path d="M16 40L24 22H31L27 36L82 28C88 27.5 92 31 90 35C88 38 82 40 74 41L16 44V40Z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1.2"/>
        <path d="M45 36L60 52H50L34 38L45 36Z" fill="#0284C7"/>
        <path d="M46 33L55 21H48L37 34L46 33Z" fill="#38BDF8"/>
        <path d="M24 22H31L29 29H21L24 22Z" fill="#0284C7"/>
        <circle cx="48" cy="36" r="1.5" fill="#0F172A"/><circle cx="55" cy="35" r="1.5" fill="#0F172A"/><circle cx="62" cy="34" r="1.5" fill="#0F172A"/><circle cx="69" cy="33" r="1.5" fill="#0F172A"/>
      </svg>`,
    island: `
      <svg viewBox="0 0 92 72" fill="none" aria-hidden="true">
        <ellipse cx="46" cy="58" rx="38" ry="8" fill="#38BDF8" fill-opacity="0.45"/>
        <path d="M16 56C22 44 70 44 76 56C65 62 27 62 16 56Z" fill="url(#g_snd)"/>
        <path d="M45 48C44 37 47 28 52 21" stroke="#92400E" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M52 21C41 14 31 18 28 24C37 22 44 23 52 21Z" fill="#16A34A"/>
        <path d="M52 21C62 12 72 17 75 24C66 22 59 23 52 21Z" fill="#22C55E"/>
        <path d="M52 21C49 11 56 8 63 11C57 14 54 17 52 21Z" fill="#15803D"/>
        <path d="M52 21C60 22 66 28 65 34C60 28 56 25 52 21Z" fill="#16A34A"/>
        <circle cx="22" cy="20" r="7" fill="#FDE047"/>
        <defs><linearGradient id="g_snd" x1="16" y1="45" x2="76" y2="60" gradientUnits="userSpaceOnUse"><stop stop-color="#FDE68A"/><stop offset="1" stop-color="#F59E0B"/></linearGradient></defs>
      </svg>`,
    yacht: `
      <svg viewBox="0 0 108 66" fill="none" aria-hidden="true">
        <ellipse cx="54" cy="58" rx="42" ry="4.5" fill="#0284C7" fill-opacity="0.32"/>
        <path d="M12 42H96L86 55H22L12 42Z" fill="#0F172A"/>
        <path d="M15 42H94L91 46H18L15 42Z" fill="#F2D08B"/>
        <path d="M24 42L30 29H74L84 42H24Z" fill="#FFFFFF"/>
        <path d="M36 29L42 20H64L70 29H36Z" fill="#F1F5F9"/>
        <rect x="33" y="33" width="38" height="4.5" rx="2" fill="#0284C7"/>
        <rect x="44" y="23" width="18" height="3.2" rx="1.5" fill="#38BDF8"/>
      </svg>`,
    club: `
      <svg viewBox="0 0 80 76" fill="none" aria-hidden="true">
        <ellipse cx="40" cy="68" rx="22" ry="4.5" fill="#15803D" fill-opacity="0.22"/>
        <path d="M18 14H62V36C62 50 51 60 40 65C29 60 18 50 18 36V14Z" fill="url(#g_clb)" stroke="#F2D08B" stroke-width="2.5"/>
        <circle cx="40" cy="36" r="14" fill="#FFFFFF"/>
        <polygon points="40,26 48,32 45,42 35,42 32,32" fill="#1E293B"/>
        <defs><linearGradient id="g_clb" x1="18" y1="14" x2="62" y2="65" gradientUnits="userSpaceOnUse"><stop stop-color="#DC2626"/><stop offset="1" stop-color="#7F1D1D"/></linearGradient></defs>
      </svg>`,
    anime: `
      <svg viewBox="0 0 76 68" fill="none" aria-hidden="true">
        <ellipse cx="38" cy="61" rx="24" ry="4" fill="#6D28D9" fill-opacity="0.22"/>
        <rect x="14" y="24" width="48" height="32" rx="6" fill="#1E1B4B"/>
        <path d="M14 24L58 11L62 21L18 34L14 24Z" fill="#312E81"/>
        <path d="M24 21L32 19L28 31L20 33L24 21Z" fill="#FFFFFF"/>
        <path d="M40 16L48 14L44 26L36 28L40 16Z" fill="#FFFFFF"/>
        <polygon points="35,33 48,40 35,47" fill="#FACC15"/>
      </svg>`,
    starship: `
      <svg viewBox="0 0 68 76" fill="none" aria-hidden="true">
        <circle cx="14" cy="18" r="1.6" fill="#FDE047"/>
        <circle cx="54" cy="14" r="1.6" fill="#FFFFFF"/>
        <circle cx="52" cy="46" r="1.3" fill="#FDE047"/>
        <path d="M34 6C40 14 43 26 43 46H25C25 26 28 14 34 6Z" fill="url(#g_rk)"/>
        <path d="M25 38L17 48H25V38Z" fill="#94A3B8"/>
        <path d="M43 38L51 48H43V38Z" fill="#94A3B8"/>
        <path d="M28 46L34 68L40 46H28Z" fill="url(#g_flm)"/>
        <circle cx="34" cy="27" r="4.2" fill="#38BDF8" stroke="#FFFFFF" stroke-width="1.6"/>
        <defs>
          <linearGradient id="g_rk" x1="25" y1="6" x2="43" y2="46" gradientUnits="userSpaceOnUse"><stop stop-color="#F8FAFC"/><stop offset="1" stop-color="#94A3B8"/></linearGradient>
          <linearGradient id="g_flm" x1="34" y1="46" x2="34" y2="68" gradientUnits="userSpaceOnUse"><stop stop-color="#FEF08A"/><stop offset="0.5" stop-color="#F97316"/><stop offset="1" stop-color="#EF4444"/></linearGradient>
        </defs>
      </svg>`,
    gacha: `
      <svg viewBox="0 0 80 78" fill="none" aria-hidden="true">
        <ellipse cx="40" cy="69" rx="22" ry="4.5" fill="#D97706" fill-opacity="0.28"/>
        <polygon points="40,10 47,29 67,29 51,41 57,60 40,48 23,60 29,41 13,29 33,29" fill="url(#g_gch)" stroke="#FEF9C3" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="40" cy="36" r="6" fill="#FFFFFF" fill-opacity="0.85"/>
        <defs><linearGradient id="g_gch" x1="16" y1="12" x2="64" y2="60" gradientUnits="userSpaceOnUse"><stop stop-color="#FEF08A"/><stop offset="0.5" stop-color="#F59E0B"/><stop offset="1" stop-color="#F97316"/></linearGradient></defs>
      </svg>`,
    studio: `
      <svg viewBox="0 0 88 72" fill="none" aria-hidden="true">
        <ellipse cx="44" cy="64" rx="30" ry="4.5" fill="#1E293B" fill-opacity="0.22"/>
        <circle cx="28" cy="23" r="11" fill="#1E293B" stroke="#F2D08B" stroke-width="2"/>
        <circle cx="52" cy="21" r="13" fill="#1E293B" stroke="#F2D08B" stroke-width="2"/>
        <rect x="18" y="33" width="44" height="24" rx="5" fill="#0F172A"/>
        <polygon points="62,39 76,33 76,57 62,51" fill="#334155"/>
        <circle cx="28" cy="23" r="3" fill="#F2D08B"/><circle cx="52" cy="21" r="3.5" fill="#F2D08B"/>
      </svg>`,
    social: `
      <svg viewBox="0 0 76 76" fill="none" aria-hidden="true">
        <ellipse cx="38" cy="68" rx="22" ry="4.5" fill="#0F172A" fill-opacity="0.24"/>
        <rect x="14" y="12" width="48" height="48" rx="14" fill="url(#g_soc)" stroke="#F2D08B" stroke-width="2"/>
        <path d="M27 24H33.5L39.5 32.5L46.5 24H50L41.2 34.7L51 48H44.5L37.8 38.8L30 48H26.5L36 36.4L27 24Z" fill="#FFFFFF"/>
        <defs><linearGradient id="g_soc" x1="14" y1="12" x2="62" y2="60" gradientUnits="userSpaceOnUse"><stop stop-color="#1E293B"/><stop offset="1" stop-color="#090A0F"/></linearGradient></defs>
      </svg>`,
    aifarm: `
      <svg viewBox="0 0 84 74" fill="none" aria-hidden="true">
        <ellipse cx="42" cy="66" rx="28" ry="4.5" fill="#0F172A" fill-opacity="0.24"/>
        <rect x="14" y="14" width="24" height="48" rx="4" fill="#0F172A" stroke="#38BDF8" stroke-width="1.5"/>
        <rect x="46" y="14" width="24" height="48" rx="4" fill="#0F172A" stroke="#22C55E" stroke-width="1.5"/>
        <rect x="19" y="22" width="14" height="3" rx="1.5" fill="#38BDF8"/>
        <rect x="19" y="30" width="14" height="3" rx="1.5" fill="#38BDF8"/>
        <rect x="19" y="38" width="14" height="3" rx="1.5" fill="#38BDF8"/>
        <rect x="51" y="22" width="14" height="3" rx="1.5" fill="#22C55E"/>
        <rect x="51" y="30" width="14" height="3" rx="1.5" fill="#22C55E"/>
        <rect x="51" y="38" width="14" height="3" rx="1.5" fill="#22C55E"/>
        <circle cx="26" cy="52" r="2.5" fill="#FACC15"/><circle cx="58" cy="52" r="2.5" fill="#FACC15"/>
      </svg>`,
    roadster: `
      <svg viewBox="0 0 92 62" fill="none" aria-hidden="true">
        <ellipse cx="46" cy="35" rx="36" ry="11" stroke="#FB923C" stroke-width="2" stroke-dasharray="4 3" transform="rotate(-12 46 35)"/>
        <path d="M16 37L30 25H58L76 34L74 42H18L16 37Z" fill="#EF4444"/>
        <path d="M33 25H55L50 19H38L33 25Z" fill="#0F172A"/>
        <circle cx="30" cy="42" r="6" fill="#1E293B"/><circle cx="62" cy="42" r="6" fill="#1E293B"/>
        <circle cx="75" cy="14" r="4" fill="#F97316"/>
      </svg>`,
    moon: `
      <svg viewBox="0 0 72 72" fill="none" aria-hidden="true">
        <circle cx="36" cy="39" r="22" fill="url(#g_mn)"/>
        <circle cx="27" cy="34" r="4" fill="#CBD5E1"/><circle cx="45" cy="43" r="5" fill="#CBD5E1"/>
        <rect x="24" y="34" width="10.5" height="5.2" rx="2" fill="#0F172A"/>
        <rect x="37.5" y="34" width="10.5" height="5.2" rx="2" fill="#0F172A"/>
        <rect x="34" y="35.5" width="4" height="1.8" fill="#0F172A"/>
        <rect x="35" y="9" width="2" height="12" fill="#F8FAFC"/>
        <polygon points="37,9 49,13 37,17" fill="#FF3B1F"/>
        <defs><radialGradient id="g_mn" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(29 30) rotate(48) scale(36)"><stop stop-color="#FEF9C3"/><stop offset="1" stop-color="#CBD5E1"/></radialGradient></defs>
      </svg>`,
    weekend: `
      <svg viewBox="0 0 80 76" fill="none" aria-hidden="true">
        <ellipse cx="40" cy="68" rx="24" ry="4.5" fill="#0284C7" fill-opacity="0.22"/>
        <rect x="14" y="18" width="52" height="44" rx="10" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="1.5"/>
        <path d="M14 28C14 22.5 18.5 18 24 18H56C61.5 18 66 22.5 66 28V32H14V28Z" fill="#FF3B1F"/>
        <rect x="25" y="12" width="5" height="11" rx="2.5" fill="#1E293B"/>
        <rect x="50" y="12" width="5" height="11" rx="2.5" fill="#1E293B"/>
        <text x="40" y="54" text-anchor="middle" font-size="18" font-weight="900" fill="#16A34A">休×3</text>
      </svg>`,
    mars_city: `
      <svg viewBox="0 0 88 74" fill="none" aria-hidden="true">
        <path d="M8 62C18 46 70 46 80 62H8Z" fill="#EA580C"/>
        <path d="M22 54C22 38 32 28 44 28C56 28 66 38 66 54H22Z" fill="#38BDF8" fill-opacity="0.32" stroke="#BAE6FD" stroke-width="2"/>
        <rect x="33" y="40" width="7" height="14" rx="1.5" fill="#FDE047"/>
        <rect x="42" y="34" width="7" height="20" rx="1.5" fill="#F59E0B"/>
        <rect x="51" y="42" width="6" height="12" rx="1.5" fill="#FDE68A"/>
        <circle cx="70" cy="18" r="2" fill="#FEF08A"/>
      </svg>`,
    solar: `
      <svg viewBox="0 0 84 74" fill="none" aria-hidden="true">
        <circle cx="42" cy="37" r="28" stroke="#94A3B8" stroke-opacity="0.65" stroke-width="1.6" stroke-dasharray="4 3"/>
        <circle cx="42" cy="37" r="19" stroke="#0284C7" stroke-opacity="0.7" stroke-width="1.6"/>
        <circle cx="42" cy="37" r="11" fill="url(#g_sun)"/>
        <circle cx="61" cy="37" r="4.2" fill="#0284C7"/>
        <circle cx="20" cy="20" r="4.8" fill="#EA580C"/>
        <circle cx="65" cy="54" r="3.8" fill="#7C3AED"/>
        <defs><radialGradient id="g_sun" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(39 34) scale(16)"><stop stop-color="#FDE047"/><stop offset="0.55" stop-color="#F97316"/><stop offset="1" stop-color="#DC2626"/></radialGradient></defs>
      </svg>`,
    dyson: `
      <svg viewBox="0 0 84 76" fill="none" aria-hidden="true">
        <circle cx="42" cy="38" r="12.5" fill="url(#g_dys)"/>
        <ellipse cx="42" cy="38" rx="30" ry="11" stroke="#D97706" stroke-width="3.2" transform="rotate(-24 42 38)"/>
        <ellipse cx="42" cy="38" rx="30" ry="11" stroke="#0284C7" stroke-width="3.2" transform="rotate(24 42 38)"/>
        <ellipse cx="42" cy="38" rx="30" ry="11" stroke="#EA580C" stroke-width="2.2" transform="rotate(90 42 38)"/>
        <defs><radialGradient id="g_dys" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(40 36) scale(15)"><stop stop-color="#FEF08A"/><stop offset="0.55" stop-color="#F97316"/><stop offset="1" stop-color="#DC2626"/></radialGradient></defs>
      </svg>`
  };

  /* Give every mounted SVG unique gradient IDs so iOS Safari never drops fills when a duplicate sits inside display:none */
  let svgSeq = 0;
  window.getIconSvg = function (id) {
    const raw = window.GameIcons[id] || '';
    if (!raw) return '';
    const suffix = '_s' + (++svgSeq);
    return raw
      .replace(/id="([^"]+)"/g, `id="$1${suffix}"`)
      .replace(/url\(#([^)]+)\)/g, `url(#$1${suffix})`);
  };
})();
