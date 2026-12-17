import { getPosterUrl, placeholderPoster } from '../archive-data.js';

function handlePosterError(event) {
  const image = event.currentTarget;
  if (image.dataset.fallback === 'true') return;
  image.dataset.fallback = 'true';
  image.src = placeholderPoster;
}

function Poster({ poster, alt, className }) {
  return (
    <img
      className={className}
      src={getPosterUrl(poster)}
      alt={alt}
      onError={handlePosterError}
    />
  );
}

export default Poster;
