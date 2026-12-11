
import { useEffect, useState } from 'react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts'

const API_URL = 'http://127.0.0.1:8000'

const COLORS = [
  '#16d9ef',
  '#3985ff',
  '#a47bff',
  '#18c99a',
  '#ffae57'
]

function CustomerSegmentation() {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchSegments = async () => {
      try {
        const response = await fetch(`${API_URL}/segments`)

        if (!response.ok) {
          throw new Error('Failed to load segmentation data')
        }

        const data = await response.json()
        setSummary(data)
      } catch (err) {
        setError(
          err.message === 'Failed to fetch'
            ? 'Cannot connect to the Backend. Make sure the API server is running.'
            : err.message
        )
      } finally {
        setLoading(false)
      }
    }

    fetchSegments()
  }, [])

  if (loading) {
    return (
      <section className="content-panel">
        <h2>Customer Segmentation</h2>
        <p>Loading segmentation data...</p>
      </section>
    )
  }

  if (error) {
    return (
      <section className="content-panel">
        <h2>Unable to Load Segmentation</h2>
        <p>{error}</p>
      </section>
    )
  }

  if (!summary || !summary.clusters?.length) {
    return (
      <section className="content-panel">
        <h2>No Segmentation Data</h2>
        <p>No cluster information is currently available.</p>
      </section>
    )
  }

  const chartData = summary.clusters.map((cluster) => ({
    name: `Cluster ${cluster.cluster}`,
    customers: cluster.customer_count
  }))

  return (
    <>
      <section className="welcome">
        <h2>AI Customer Segmentation</h2>
        <p>
          Discover customer groups based on usage behavior
          using PCA and K-Means clustering.
        </p>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <p>Total Segmented Customers</p>
          <h2>
            {summary.total_customers.toLocaleString('en-US')}
          </h2>
          <span>Customers included in the clustering dataset</span>
        </div>

        <div className="stat-card">
          <p>Number of Clusters</p>
          <h2>{summary.total_clusters}</h2>
          <span>Customer groups identified by K-Means</span>
        </div>

        <div className="stat-card">
          <p>Silhouette Score</p>
          <h2>{summary.silhouette_score.toFixed(3)}</h2>
          <span>Clustering quality evaluation</span>
        </div>

        <div className="stat-card">
          <p>Clustering Algorithm</p>
          <h2>PCA + K-Means</h2>
          <span>4 PCA components and 5 clusters</span>
        </div>
      </section>

      <section className="charts-grid">
        <div className="chart-panel">
          <div className="chart-header">
            <div>
              <h2>Customer Distribution</h2>
              <p>Number of customers in each cluster</p>
            </div>

            <span className="chart-period">5 Clusters</span>
          </div>

          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid
                  stroke="#20334b"
                  strokeDasharray="3 3"
                />

                <XAxis
                  dataKey="name"
                  stroke="#8294aa"
                  tickLine={false}
                  axisLine={false}
                />

                <YAxis
                  stroke="#8294aa"
                  tickLine={false}
                  axisLine={false}
                />

                <Tooltip
                  contentStyle={{
                    background: '#101c2e',
                    border: '1px solid #16d9ef',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                />

                <Bar
                  dataKey="customers"
                  name="Customers"
                  radius={[6, 6, 0, 0]}
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-panel">
          <div className="chart-header">
            <div>
              <h2>Cluster Proportions</h2>
              <p>Percentage of customers in each group</p>
            </div>

            <span className="chart-period">Distribution</span>
          </div>

          <div className="plan-chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="customers"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  outerRadius={95}
                  innerRadius={55}
                  paddingAngle={4}
                  stroke="none"
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>

                <Tooltip
                  contentStyle={{
                    background: '#101c2e',
                    border: '1px solid #16d9ef',
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                  formatter={(value) => [
                    `${value} Customers`,
                    'Size'
                  ]}
                />

                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  formatter={(value) => (
                    <span className="legend-text">{value}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="content-panel">
        <div className="chart-header">
          <div>
            <h2>Cluster Overview</h2>
            <p>Actual results from the trained PCA + K-Means model</p>
          </div>
        </div>

        <div className="table-wrapper">
          <table className="customers-table">
            <thead>
              <tr>
                <th>Cluster</th>
                <th>Customers</th>
                <th>Percentage</th>
              </tr>
            </thead>

            <tbody>
              {summary.clusters.map((cluster, index) => {
                const percentage =
                  (cluster.customer_count / summary.total_customers) * 100

                return (
                  <tr key={cluster.cluster}>
                    <td>
                      <span
                        className="cluster-indicator"
                        style={{
                          backgroundColor:
                            COLORS[index % COLORS.length]
                        }}
                      />

                      Cluster {cluster.cluster}
                    </td>

                    <td>
                      {cluster.customer_count.toLocaleString('en-US')}
                    </td>

                    <td>{percentage.toFixed(2)}%</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="content-panel">
        <h2>Model Information</h2>

        <p>
          The segmentation pipeline uses StandardScaler to normalize
          customer behavior features, PCA to reduce dimensionality
          to 4 components, and K-Means to identify 5 customer groups.
        </p>

        <p>
          Silhouette Score: {summary.silhouette_score.toFixed(4)}
        </p>

        <p className="demo-note">
          These results represent the 2,000 customers in the
          usage behavior dataset, not the entire customer database.
        </p>
      </section>
    </>
  )
}

export default CustomerSegmentation
