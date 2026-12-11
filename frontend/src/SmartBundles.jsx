
import { useState } from 'react';

const API = 'http://127.0.0.1:8000';

const availableServices = [
  'Antivirus',
  'Device_Installment',
  'Intl_Calling',
  'Mobile_Data_Pack',
  'Roaming_Pack'
];

function SmartBundles() {
  const [services, setServices] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleServiceChange = (service) => {
    setServices((previous) =>
      previous.includes(service)
        ? previous.filter((item) => item !== service)
        : [...previous, service]
    );

    setRecommendations([]);
    setError('');
  };

  const loadRecommendations = async () => {
    if (services.length === 0) {
      setError('Please select at least one service.');
      return;
    }

    setLoading(true);
    setError('');
    setRecommendations([]);

    try {
      const response = await fetch(`${API}/recommend-bundles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          current_services: services
        })
      });

      const data = await response.json();

      console.log('Smart Bundles API Response:', data);

      if (!response.ok) {
        throw new Error(
          typeof data.detail === 'string'
            ? data.detail
            : JSON.stringify(data.detail || 'Recommendation failed.')
        );
      }

      const results = Array.isArray(data)
        ? data
        : data.recommendations || [];

      setRecommendations(results);

    } catch (err) {
      setError(
        err.message === 'Failed to fetch'
          ? 'Cannot connect to the backend.'
          : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  const formatService = (service) => {
    if (Array.isArray(service)) {
      return service.map(formatService).join(', ');
    }

    if (typeof service === 'object' && service !== null) {
      return Object.values(service).map(formatService).join(', ');
    }

    return String(service || 'Recommended service')
      .replace(/_/g, ' ');
  };

  const getRecommendedService = (item) => {
    return (
      item.recommended_service ??
      item.recommended_services ??
      item.service ??
      item.consequent ??
      item.recommendation ??
      item.item ??
      item.items ??
      item.next_service ??
      'Service recommendation'
    );
  };

  const getAssociationStrength = (item) => {
    if (item.association_strength) {
      return item.association_strength;
    }

    if (item.lift !== undefined) {
      return Number(item.lift) > 1
        ? 'Positive Association'
        : Number(item.lift) < 1
          ? 'Weak Association'
          : 'Neutral Association';
    }

    return 'Not available';
  };

  return (
    <section className="prediction-panel">

      <div className="prediction-heading">
        <div>
          <h2>Smart Bundle Recommendations</h2>
          <p>
            Discover services that may complement your
            current subscriptions.
          </p>
        </div>

        <span className="chart-period">
          Apriori Algorithm
        </span>
      </div>

      <div className="form-section">
        <h3>Select Your Current Services</h3>

        <div className="form-grid">
          {availableServices.map((service) => (
            <label className="form-field" key={service}>
              <span>
                <input
                  type="checkbox"
                  checked={services.includes(service)}
                  onChange={() => handleServiceChange(service)}
                />
                {' '}
                {service.replace(/_/g, ' ')}
              </span>
            </label>
          ))}
        </div>

        <button
          type="button"
          className="predict-button"
          onClick={loadRecommendations}
          disabled={loading}
        >
          {loading
            ? 'Finding Recommendations...'
            : 'Get Recommendations'}
        </button>
      </div>

      {error && (
        <div className="prediction-message">
          <h3>Request Failed</h3>
          <p>{error}</p>
        </div>
      )}

      {recommendations.length > 0 && (
        <div className="content-panel">
          <h3>Recommended Bundles</h3>

          <div className="form-grid">
            {recommendations.map((item, index) => (
              <div
                key={index}
                className="stat-card"
                style={{ marginBottom: '15px' }}
              >
                <h3>
                  {formatService(getRecommendedService(item))}
                </h3>

                <p>
                  <strong>Confidence:</strong>{' '}
                  {item.confidence !== undefined
                    ? `${(Number(item.confidence) * 100).toFixed(2)}%`
                    : 'N/A'}
                </p>

                <p>
                  <strong>Support:</strong>{' '}
                  {item.support !== undefined
                    ? Number(item.support).toFixed(4)
                    : 'N/A'}
                </p>

                <p>
                  <strong>Lift:</strong>{' '}
                  {item.lift !== undefined
                    ? Number(item.lift).toFixed(4)
                    : 'N/A'}
                </p>

                <p>
                  <strong>Association:</strong>{' '}
                  {getAssociationStrength(item)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading &&
        !error &&
        recommendations.length === 0 &&
        services.length > 0 && (
          <p>
            No recommendations found. Try selecting different services.
          </p>
        )}

    </section>
  );
}

export default SmartBundles;
