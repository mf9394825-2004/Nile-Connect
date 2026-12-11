
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts'

import './App.css'

const COLORS = ['#16d9ef', '#3985ff', '#a47bff', '#36d99a', '#ffb454']

const tooltipStyle = {
  background: '#101c2e',
  border: '1px solid #16d9ef',
  borderRadius: '8px',
  color: '#fff'
}

function Dashboard({ customers = [], loading = false, error = '' }) {
  const validCustomers = Array.isArray(customers) ? customers : []

  const totalCustomers = validCustomers.length

  const bills = validCustomers
    .map((customer) => Number(customer.monthly_bill_egp))
    .filter((bill) => Number.isFinite(bill) && bill >= 0)

  const totalBills = bills.reduce((sum, bill) => sum + bill, 0)

  const averageBill = bills.length
    ? totalBills / bills.length
    : 0

  const churnCustomers = validCustomers.filter((customer) => {
    const value = customer.churn
    return value === true || value === 1 || value === 'Yes'
  }).length

  const churnRate = totalCustomers
    ? (churnCustomers / totalCustomers) * 100
    : 0

  const planCounts = {}

  validCustomers.forEach((customer) => {
    const plan = customer.plan || 'Unknown'
    planCounts[plan] = (planCounts[plan] || 0) + 1
  })

  const planData = Object.entries(planCounts).map(([name, count]) => ({
    name,
    customers: count
  }))

  const governorateCounts = {}

  validCustomers.forEach((customer) => {
    const governorate = customer.governorate || 'Unknown'
    governorateCounts[governorate] =
      (governorateCounts[governorate] || 0) + 1
  })

  const governorateData = Object.entries(governorateCounts)
    .map(([name, customers]) => ({ name, customers }))
    .sort((a, b) => b.customers - a.customers)
    .slice(0, 7)

  const averageDataUsage = totalCustomers
    ? validCustomers.reduce(
        (sum, customer) => sum + (Number(customer.data_usage_gb) || 0),
        0
      ) / totalCustomers
    : 0

  const averageVoiceMinutes = totalCustomers
    ? validCustomers.reduce(
        (sum, customer) => sum + (Number(customer.voice_minutes) || 0),
        0
      ) / totalCustomers
    : 0

  const homeInternetCustomers = validCustomers.filter(
    (customer) => customer.has_home_internet === 'Yes'
  ).length

  const formatNumber = (value) =>
    Number(value).toLocaleString('en-EG', {
      maximumFractionDigits: 2
    })

  if (loading) {
    return (
      <section className="content-panel">
        <h2>Loading Dashboard...</h2>
        <p>Fetching real customer data from the database.</p>
      </section>
    )
  }

  if (error) {
    return (
      <section className="content-panel">
        <h2>Dashboard Connection Error</h2>
        <p>{error}</p>
      </section>
    )
  }

  return (
    <>
      <section className="welcome">
        <h2>Telecom Intelligence at a Glance</h2>
        <p>
          Real-time analytics based on registered Nile Connect customers.
        </p>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <p>Total Customers</p>
          <h2>{formatNumber(totalCustomers)}</h2>
          <span>Registered customers</span>
        </div>

        <div className="stat-card">
          <p>Average Monthly Bill</p>
          <h2>EGP {formatNumber(averageBill)}</h2>
          <span>Average per customer</span>
        </div>

        <div className="stat-card">
          <p>Total Monthly Bills</p>
          <h2>EGP {formatNumber(totalBills)}</h2>
          <span>Sum of recorded customer bills</span>
        </div>

        <div className="stat-card">
          <p>Churn Rate</p>
          <h2>{formatNumber(churnRate)}%</h2>
          <span>
            {churnCustomers} recorded churn customers
          </span>
        </div>
      </section>

      <section className="charts-grid">
        <div className="chart-panel">
          <div className="chart-header">
            <div>
              <h2>Customers by Plan</h2>
              <p>Real subscription distribution</p>
            </div>
          </div>

          <div className="plan-chart-container">
            {planData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={planData}
                    dataKey="customers"
                    nameKey="name"
                    cx="50%"
                    cy="45%"
                    outerRadius={95}
                    innerRadius={55}
                    paddingAngle={4}
                    stroke="none"
                  >
                    {planData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>

                  <Tooltip
                    contentStyle={tooltipStyle}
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
            ) : (
              <p>No plan data available.</p>
            )}
          </div>
        </div>

        <div className="chart-panel">
          <div className="chart-header">
            <div>
              <h2>Customers by Governorate</h2>
              <p>Top registered locations</p>
            </div>
          </div>

          <div className="chart-container">
            {governorateData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={governorateData}>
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
                    allowDecimals={false}
                  />

                  <Tooltip contentStyle={tooltipStyle} />

                  <Bar
                    dataKey="customers"
                    name="Customers"
                    fill="#16d9ef"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p>No governorate data available.</p>
            )}
          </div>
        </div>

        <div className="chart-panel">
          <div className="chart-header">
            <div>
              <h2>Average Usage</h2>
              <p>Customer consumption indicators</p>
            </div>
          </div>

          <div className="usage-summary">
            <div className="usage-item">
              <span>Internet Usage</span>
              <strong>{formatNumber(averageDataUsage)} GB</strong>
            </div>

            <div className="usage-item">
              <span>Voice Minutes</span>
              <strong>{formatNumber(averageVoiceMinutes)}</strong>
            </div>

            <div className="usage-item">
              <span>Home Internet Customers</span>
              <strong>{homeInternetCustomers}</strong>
            </div>
          </div>
        </div>

        <div className="chart-panel">
          <div className="chart-header">
            <div>
              <h2>Database Summary</h2>
              <p>Current registered customer records</p>
            </div>
          </div>

          <div className="usage-summary">
            <div className="usage-item">
              <span>Customers with billing data</span>
              <strong>{bills.length}</strong>
            </div>

            <div className="usage-item">
              <span>Subscription plans</span>
              <strong>{planData.length}</strong>
            </div>

            <div className="usage-item">
              <span>Governorates represented</span>
              <strong>{governorateData.length}</strong>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

export default Dashboard
