// ProofImage.jsx
// Shows a proof that is an image. The file is private, so it is downloaded with the login token
// first (an <img> alone can't send the token), then shown from a temporary address.
// Props:
//   justificationId - whose proof
//   alt             - description of the image

import { useState, useEffect } from 'react';
import LoadingSpinner from '../../../../components/LoadingSpinner';
import { getProofUrl } from '../../services/absenceService';

function ProofImage({ justificationId, alt }) {
  const [url, setUrl] = useState(null); // null = still loading
  const [error, setError] = useState('');

  useEffect(() => {
    let temporaryUrl = null;
    let closed = false; // true when the modal was closed before the download ended
    getProofUrl(justificationId)
      .then((newUrl) => {
        temporaryUrl = newUrl;
        if (closed) URL.revokeObjectURL(newUrl);
        else setUrl(newUrl);
      })
      .catch((err) => setError(err.message));
    // Cleanup: free the memory of the image when it's no longer shown.
    return () => {
      closed = true;
      if (temporaryUrl) URL.revokeObjectURL(temporaryUrl);
    };
  }, [justificationId]);

  if (error) return <p className="text-danger-custom">{error}</p>;
  if (!url) return <LoadingSpinner text="Loading the proof..." />;
  return <img src={url} alt={alt} className="rq-proof-preview" />;
}

export default ProofImage;
