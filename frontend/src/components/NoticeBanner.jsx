function NoticeBanner({ variant = 'info', message }) {
  if (!message) {
    return null;
  }

  return <div className={`notice-banner ${variant}`}>{message}</div>;
}

export default NoticeBanner;

