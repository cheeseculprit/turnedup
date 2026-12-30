// Runs before the page is drawn, so a dark page never flashes white.
// Follows the device until the person picks a side with the moon/sun button.
{
  let theme;
  try { theme = localStorage.getItem('theme'); } catch { /* storage is blocked */ }
  if (theme !== 'dark' && theme !== 'light') theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
}
