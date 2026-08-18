const ARTICLE_VIEW_TRACK_KEY = 'jsppharm_article_view_tracking';
const ARTICLE_VIEW_TRACK_WINDOW_MS = 30 * 60 * 1000;

const readTrackedViews = () => {
  if (typeof window === 'undefined') {
    return {};
  }

  try {
    const storedValue = window.localStorage.getItem(ARTICLE_VIEW_TRACK_KEY);
    return storedValue ? JSON.parse(storedValue) : {};
  } catch (error) {
    console.error('Failed to read tracked article views:', error);
    return {};
  }
};

const writeTrackedViews = (trackedViews) => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(ARTICLE_VIEW_TRACK_KEY, JSON.stringify(trackedViews));
  } catch (error) {
    console.error('Failed to save tracked article views:', error);
  }
};

export const trackArticleView = async (articleId) => {
  if (!articleId || articleId === 'undefined' || articleId === 'null') {
    return false;
  }

  const normalizedId = String(articleId);
  const now = Date.now();
  const trackedViews = readTrackedViews();
  const lastTrackedAt = trackedViews[normalizedId];

  if (lastTrackedAt && now - Number(lastTrackedAt) < ARTICLE_VIEW_TRACK_WINDOW_MS) {
    return false;
  }

  try {
    const response = await fetch(`https://jsppharm.com/api/api/articles/${articleId}/views/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        article_id: articleId,
        view_count: 1,
      }),
    });

    if (!response.ok) {
      console.warn(`Failed to record article view for ${articleId}: ${response.status}`);
      return false;
    }

    trackedViews[normalizedId] = now;
    writeTrackedViews(trackedViews);
    return true;
  } catch (error) {
    console.error('Unable to record article view:', error);
    return false;
  }
};
