
import SmartBundles from './SmartBundles'
import { useState, useEffect } from 'react'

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

import CustomersManagement from './CustomersManagement'
import CustomerSegmentation from './CustomerSegmentation'
import './App.css'

const API = 'http://127.0.0.1:8000'

const colors = [
  '#2563EB',
  '#0F766E',
  '#D97706',
  '#64748B',
  '#7C3AED'
]

const tooltipStyle = {
  background: '#151827',
  border: '1px solid #475569',
  borderRadius: '10px',
  color: '#FFFFFF',
  padding: '12px 16px',
  boxShadow: '0 8px 25px rgba(0, 0, 0, 0.3)',
  fontSize: '14px',
  fontWeight: 600
}

const axisTickStyle = {
  fill: '#CBD5E1',
  fontSize: 13,
  fontWeight: 600
}

const initialForm = {
  age: '',
  tenure_months: '',
  data_usage_gb: '',
  voice_minutes: '',
  sms_count: '',
  num_services: '',
  support_calls: '',
  late_payments: '',
  monthly_bill_egp: '',
  gender: 'Male',
  governorate: 'Cairo',
  contract_type: 'Monthly',
  plan: 'Basic',
  payment_method: 'Credit card',
  device_type: 'Android',
  has_home_internet: 'Yes'
}

const profileFields = [
  {
    name: 'gender',
    label: 'Gender',
    options: ['Male', 'Female']
  },
  {
    name: 'governorate',
    label: 'Governorate',
    options: [
      'Cairo',
      'Giza',
      'Assiut',
      'Aswan',
      'Beni Suef',
      'Dakahlia',
      'Gharbia',
      'Minya',
      'Sharqia'
    ]
  },
  {
    name: 'contract_type',
    label: 'Contract Type',
    options: ['Monthly', '1-Year', '2-Year']
  },
  {
    name: 'plan',
    label: 'Subscription Plan',
    options: ['Basic', 'Standard', 'Premium']
  },
  {
    name: 'payment_method',
    label: 'Payment Method',
    options: [
      'Cash at store',
      'Credit card',
      'Mobile wallet'
    ]
  },
  {
    name: 'device_type',
    label: 'Device Type',
    options: ['Android', 'iPhone', 'Other']
  },
  {
    name: 'has_home_internet',
    label: 'Home Internet',
    options: ['Yes', 'No']
  }
]

function CustomerProfileFields({ formData, onChange }) {
  return (
    <div className="form-section">
      <h3>Customer Profile</h3>

      <div className="form-grid">
        {profileFields.map((field) => (
          <label className="form-field" key={field.name}>
            {field.label}

            <select
              name={field.name}
              value={formData[field.name]}
              onChange={onChange}
            >
              {field.options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </div>
  )
}

function App() {
  const [activePage, setActivePage] = useState('Overview')
  const [formData, setFormData] = useState(initialForm)

  // Billing states
  const [prediction, setPrediction] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Save customer states
  const [customerName, setCustomerName] = useState('')
  const [savingCustomer, setSavingCustomer] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [saveError, setSaveError] = useState('')

  // Churn states
  const [churnPrediction, setChurnPrediction] = useState(null)
  const [churnLoading, setChurnLoading] = useState(false)
  const [churnError, setChurnError] = useState('')

  // Customer database states
  const [customers, setCustomers] = useState([])
  const [customersLoading, setCustomersLoading] = useState(true)
  const [customersError, setCustomersError] = useState('')

  // Dashboard analytics states
  const [analytics, setAnalytics] = useState(null)
  const [analyticsError, setAnalyticsError] = useState('')

  // Refresh dashboard data
  const refreshDashboardData = async () => {
    setCustomersLoading(true)
    setCustomersError('')
    setAnalyticsError('')

    try {
      const [customersResponse, analyticsResponse] = await Promise.all([
        fetch(`${API}/customers`),
        fetch(`${API}/analytics/overview`)
      ])

      if (customersResponse.ok) {
        const customersData = await customersResponse.json()
        setCustomers(customersData)
      } else {
        setCustomersError('Failed to load customers.')
      }

      if (analyticsResponse.ok) {
        const analyticsData = await analyticsResponse.json()
        setAnalytics(analyticsData)
      } else {
        setAnalyticsError('Failed to load dashboard analytics.')
      }
    } catch (err) {
      const message =
        err.message === 'Failed to fetch'
          ? 'Cannot connect to the backend.'
          : err.message

      setCustomersError(message)
      setAnalyticsError(message)
    } finally {
      setCustomersLoading(false)
    }
  }

  useEffect(() => {
    refreshDashboardData()
  }, [])

  // Shared input handler
  const handleInputChange = (event) => {
    const { name, value } = event.target

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }))

    setPrediction(null)
    setError('')
    setChurnPrediction(null)
    setChurnError('')
    setSaveMessage('')
    setSaveError('')
  }

  // Billing prediction
  const handleSubmit = async (event) => {
    event.preventDefault()

    setLoading(true)
    setPrediction(null)
    setError('')
    setSaveMessage('')
    setSaveError('')

    const numericFields = [
      'age',
      'tenure_months',
      'data_usage_gb',
      'voice_minutes',
      'sms_count',
      'num_services',
      'support_calls',
      'late_payments'
    ]

    const customerData = { ...formData }

    numericFields.forEach((field) => {
      customerData[field] = Number(customerData[field])
    })

    customerData.monthly_bill_egp = 0

    try {
      const response = await fetch(`${API}/predict`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(customerData)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail
            ? typeof data.detail === 'string'
              ? data.detail
              : JSON.stringify(data.detail)
            : 'Billing prediction request failed.'
        )
      }

      const predictedBill = Number(data.predicted_monthly_bill_egp)

      setPrediction(predictedBill)

      setFormData((previous) => ({
        ...previous,
        monthly_bill_egp: String(predictedBill)
      }))

      setChurnPrediction(null)
      setChurnError('')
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

  // Save customer after billing prediction
  const handleSaveCustomer = async () => {
    if (prediction === null) return

    if (!customerName.trim()) {
      setSaveError('Please enter the customer name.')
      return
    }

    setSavingCustomer(true)
    setSaveMessage('')
    setSaveError('')

    const numericFields = [
      'age',
      'tenure_months',
      'data_usage_gb',
      'voice_minutes',
      'sms_count',
      'num_services',
      'support_calls',
      'late_payments'
    ]

    const customerData = {
      ...formData,
      customer_name: customerName.trim(),
      monthly_bill_egp: Number(prediction)
    }

    numericFields.forEach((field) => {
      customerData[field] = Number(customerData[field])
    })

    try {
      const response = await fetch(`${API}/customers`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(customerData)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          typeof data.detail === 'string'
            ? data.detail
            : JSON.stringify(data.detail || 'Could not save customer.')
        )
      }

      setSaveMessage('Customer saved successfully in the database.')
      setCustomerName('')

      await refreshDashboardData()
    } catch (err) {
      setSaveError(
        err.message === 'Failed to fetch'
          ? 'Cannot connect to the backend.'
          : err.message
      )
    } finally {
      setSavingCustomer(false)
    }
  }

  // Churn prediction
  const handleChurnSubmit = async (event) => {
    event.preventDefault()

    setChurnLoading(true)
    setChurnPrediction(null)
    setChurnError('')

    const numericFields = [
      'age',
      'tenure_months',
      'data_usage_gb',
      'voice_minutes',
      'sms_count',
      'num_services',
      'support_calls',
      'late_payments',
      'monthly_bill_egp'
    ]

    const customerData = { ...formData }

    numericFields.forEach((field) => {
      customerData[field] = Number(customerData[field])
    })

    try {
      const response = await fetch(`${API}/predict-churn`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(customerData)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.detail
            ? typeof data.detail === 'string'
              ? data.detail
              : JSON.stringify(data.detail)
            : 'Churn prediction request failed.'
        )
      }

      setChurnPrediction(data)
    } catch (err) {
      setChurnError(
        err.message === 'Failed to fetch'
          ? 'Cannot connect to the backend. Make sure the API server is running.'
          : err.message
      )
    } finally {
      setChurnLoading(false)
    }
  }

  // Navigation
  const navigation = [
    'Overview',
    'Customers Management',
    'Billing Prediction',
    'Churn Prediction',
    'Customer Segmentation',
    'Smart Bundles',
    'Model Performance'
  ]

  // Dashboard chart data
  const planData = analytics?.customers_by_plan || []
  const governorateData = analytics?.customers_by_governorate || []

  const usageData = analytics
    ? [
        {
          category: 'Internet',
          usage: analytics.usage_statistics.average_data_usage_gb,
          unit: 'GB'
        },
        {
          category: 'Voice',
          usage: analytics.usage_statistics.average_voice_minutes,
          unit: 'Minutes'
        },
        {
          category: 'SMS',
          usage: analytics.usage_statistics.average_sms_count,
          unit: 'Messages'
        }
      ]
    : []

  // Formatting helpers
  const formatAverageBill = (value) => {
    if (value == null) return '--'

    return `EGP ${Number(value).toLocaleString('en-EG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`
  }

  const formatMoney = (value) => {
    return `EGP ${Number(value || 0).toLocaleString('en-EG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`
  }

  return (
    <div className="app">

      {/* Sidebar */}
      <aside className="sidebar">
        <h2 className="logo">
          NILE<span>CONNECT</span>
        </h2>

        <p className="nav-label">MAIN MENU</p>

        <nav>
          {navigation.map((item) => (
            <button
              key={item}
              className={`nav-link ${
                activePage === item ? 'active' : ''
              }`}
              onClick={() => {
                setActivePage(item)

                setPrediction(null)
                setError('')
                setChurnPrediction(null)
                setChurnError('')
                setSaveMessage('')
                setSaveError('')
              }}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span>AI TELECOM PLATFORM</span>
          <p>Version 1.0.0</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">

        {/* Topbar */}
        <header className="topbar">
          <div>
            <p className="breadcrumb">
              NILE CONNECT / {activePage.toUpperCase()}
            </p>

            <h1>
              {activePage === 'Overview'
                ? 'Overview Dashboard'
                : activePage}
            </h1>
          </div>

          <div className="system-status">
            <span className="status-dot"></span>
            System Operational
          </div>
        </header>

        {/* Overview Dashboard */}
        {activePage === 'Overview' && (
          <>
            <section className="welcome">
              <h2>Telecom Intelligence at a Glance</h2>
              <p>
                Monitor your business performance and AI-powered insights.
              </p>
            </section>

            <section className="stats-grid">

              <div className="stat-card">
                <p>Total Customers</p>
                <h2>
                  {customersLoading
                    ? '...'
                    : customersError
                      ? '--'
                      : customers.length.toLocaleString('en-US')}
                </h2>
                <span>
                  {customersError
                    ? 'Unable to load customer data'
                    : 'Live customer database'}
                </span>
              </div>

              <div className="stat-card">
                <p>Average Monthly Bill</p>
                <h2>
                  {analytics
                    ? formatAverageBill(analytics.average_monthly_bill)
                    : '--'}
                </h2>
                <span>
                  {analytics?.customers_with_bill ?? 0} customers with billing data
                </span>
              </div>

              <div className="stat-card">
                <p>Actual Churn Rate</p>
                <h2>
                  {analytics?.actual_churn_rate == null
                    ? '--'
                    : `${analytics.actual_churn_rate}%`}
                </h2>
                <span>
                  {analytics?.known_churn_customers ?? 0} customers with known churn status
                </span>
              </div>

              <div className="stat-card">
                <p>Total Monthly Billings</p>
                <h2>
                  {analytics
                    ? formatMoney(analytics.total_monthly_billings)
                    : '--'}
                </h2>
                <span>Sum of recorded monthly bills</span>
              </div>

            </section>

            {analyticsError && (
              <p className="error-message">{analyticsError}</p>
            )}

            <section className="charts-grid">

              {/* Customers by Plan */}
              <div className="chart-panel">
                <div className="chart-header">
                  <div>
                    <h2>Customer Distribution</h2>
                    <p>Customers by subscription plan</p>
                  </div>
                  <span className="chart-period">Live Data</span>
                </div>

                <div className="plan-chart-container">
                  {customersLoading ? (
                    <p>Loading customer data...</p>
                  ) : planData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={planData}
                          dataKey="count"
                          nameKey="name"
                          cx="50%"
                          cy="45%"
                          outerRadius={110}
                          innerRadius={65}
                          paddingAngle={4}
                          stroke="none"
                        >
                          {planData.map((entry, index) => (
                            <Cell
                              key={entry.name}
                              fill={colors[index % colors.length]}
                            />
                          ))}
                        </Pie>

                        <Tooltip
                          contentStyle={tooltipStyle}
                          formatter={(value) => [
                            `${Number(value).toLocaleString()} Customers`,
                            'Subscribers'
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
                  ) : (
                    <p>No customer plan data available.</p>
                  )}
                </div>
              </div>

              {/* Database Insights */}
              <div className="chart-panel">
                <div className="chart-header">
                  <div>
                    <h2>Database Insights</h2>
                    <p>Real customer database overview</p>
                  </div>
                  <span className="chart-period">Live Data</span>
                </div>

                {customersLoading ? (
                  <p>Loading database insights...</p>
                ) : analytics ? (
                  <div className="database-insights">
                    <div className="insight-row">
                      <div>
                        <span>Total Registered Customers</span>
                        <small>All customer records</small>
                      </div>
                      <strong>
                        {Number(analytics.total_customers).toLocaleString('en-US')}
                      </strong>
                    </div>

                    <div className="insight-row">
                      <div>
                        <span>Customers with Billing Data</span>
                        <small>Records with monthly bills</small>
                      </div>
                      <strong>
                        {Number(analytics.customers_with_bill).toLocaleString('en-US')}
                      </strong>
                    </div>

                    <div className="insight-row">
                      <div>
                        <span>Known Churn Status</span>
                        <small>Customers with known status</small>
                      </div>
                      <strong>
                        {Number(analytics.known_churn_customers).toLocaleString('en-US')}
                      </strong>
                    </div>

                    <div className="insight-row">
                      <div>
                        <span>Subscription Plans</span>
                        <small>Available plan categories</small>
                      </div>
                      <strong>{planData.length}</strong>
                    </div>

                    <div className="insight-row">
                      <div>
                        <span>Governorates</span>
                        <small>Represented locations</small>
                      </div>
                      <strong>
                        {analytics.customers_by_governorate?.length || 0}
                      </strong>
                    </div>
                  </div>
                ) : (
                  <p>No database insights available.</p>
                )}
              </div>

              {/* Customers by Governorate */}
              <div className="chart-panel">
                <div className="chart-header">
                  <div>
                    <h2>Customers by Governorate</h2>
                    <p>Geographical customer distribution</p>
                  </div>
                  <span className="chart-period">Live Data</span>
                </div>

                <div className="chart-container">
                  {customersLoading ? (
                    <p>Loading customer data...</p>
                  ) : governorateData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={governorateData}>
                        <CartesianGrid
                          stroke="rgba(148, 163, 184, 0.16)"
                          strokeDasharray="3 3"
                        />

                        <XAxis
                          dataKey="name"
                          stroke="#94A3B8"
                          tickLine={false}
                          axisLine={false}
                          tick={axisTickStyle}
                        />

                        <YAxis
                          stroke="#94A3B8"
                          tickLine={false}
                          axisLine={false}
                          tick={axisTickStyle}
                        />

                        <Tooltip
                          contentStyle={tooltipStyle}
                          formatter={(value) => [value, 'Customers']}
                        />

                        <Bar
                          dataKey="count"
                          fill="#2563EB"
                          radius={[8, 8, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p>No governorate data available.</p>
                  )}
                </div>
              </div>

              {/* Average Usage */}
              <div className="chart-panel">
                <div className="chart-header">
                  <div>
                    <h2>Average Usage Analytics</h2>
                    <p>Average usage across registered customers</p>
                  </div>
                  <span className="chart-period">Live Data</span>
                </div>

                <div className="chart-container">
                  {customersLoading ? (
                    <p>Loading usage data...</p>
                  ) : analytics && customers.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={usageData} barSize={48}>
                        <CartesianGrid
                          stroke="rgba(148, 163, 184, 0.16)"
                          strokeDasharray="3 3"
                        />

                        <XAxis
                          dataKey="category"
                          stroke="#94A3B8"
                          tickLine={false}
                          axisLine={false}
                          tick={axisTickStyle}
                        />

                        <YAxis
                          stroke="#94A3B8"
                          tickLine={false}
                          axisLine={false}
                          tick={axisTickStyle}
                        />

                        <Tooltip
                          contentStyle={tooltipStyle}
                          formatter={(value, name, item) => [
                            `${value} ${item.payload.unit}`,
                            'Average'
                          ]}
                        />

                        <Bar dataKey="usage" radius={[8, 8, 0, 0]}>
                          {usageData.map((entry, index) => (
                            <Cell
                              key={entry.category}
                              fill={colors[index % colors.length]}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p>No usage data available yet.</p>
                  )}
                </div>
              </div>

            </section>

            <section className="content-panel">
              <h2>AI Intelligence Center</h2>
              <p>
                Billing, Churn and Customer Segmentation models are connected
                to the backend. Dashboard statistics are calculated from
                registered customer records.
              </p>
            </section>
          </>
        )}

        {/* Customers Management */}
        {activePage === 'Customers Management' && (
          <CustomersManagement
            onCustomersChanged={refreshDashboardData}
          />
        )}

        {/* Billing Prediction */}
        {activePage === 'Billing Prediction' && (
          <>
            <section className="welcome">
              <h2>Monthly Bill Prediction</h2>
              <p>
                Enter customer information to prepare a monthly bill prediction.
              </p>
            </section>

            <section className="prediction-panel">
              <div className="prediction-heading">
                <div>
                  <h2>Customer Information</h2>
                  <p>
                    Complete the fields below to prepare a prediction.
                  </p>
                </div>
                <span className="chart-period">Regression Model</span>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="form-section">
                  <h3>Usage Information</h3>

                  <div className="form-grid">
                    {[
                      { name: 'age', label: 'Age', min: '18', max: '100' },
                      { name: 'tenure_months', label: 'Tenure (Months)', min: '0' },
                      { name: 'data_usage_gb', label: 'Data Usage (GB)', min: '0', step: '0.1' },
                      { name: 'voice_minutes', label: 'Voice Minutes', min: '0' },
                      { name: 'sms_count', label: 'SMS Count', min: '0' },
                      { name: 'num_services', label: 'Number of Services', min: '0' },
                      { name: 'support_calls', label: 'Support Calls', min: '0' },
                      { name: 'late_payments', label: 'Late Payments', min: '0' }
                    ].map((field) => (
                      <label className="form-field" key={field.name}>
                        {field.label}
                        <input
                          type="number"
                          name={field.name}
                          min={field.min}
                          max={field.max}
                          step={field.step || '1'}
                          value={formData[field.name]}
                          onChange={handleInputChange}
                          required
                        />
                      </label>
                    ))}
                  </div>
                </div>

                <CustomerProfileFields
                  formData={formData}
                  onChange={handleInputChange}
                />

                <button
                  className="predict-button"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? 'Predicting...' : 'Prepare Prediction'}
                </button>
              </form>

              {prediction !== null && (
                <div className="prediction-message">
                  <h3>Prediction Successful</h3>
                  <p>Estimated Monthly Bill</p>
                  <h2>{formatMoney(prediction)}</h2>
                  <p>
                    Predicted by the Nile Connect Billing Regression Model.
                  </p>
                  <p>
                    This value has been transferred automatically to
                    Churn Prediction.
                  </p>
                </div>
              )}

              {error && (
                <div className="prediction-message">
                  <h3>Prediction Failed</h3>
                  <p>{error}</p>
                </div>
              )}

              {prediction !== null && (
                <div className="content-panel">
                  <h3>Save Customer</h3>
                  <p>
                    The prediction has not been saved yet.
                    Enter the customer name and save the customer
                    if you want to add this record to the database.
                  </p>

                  <div className="form-grid">
                    <label className="form-field">
                      Customer Name
                      <input
                        type="text"
                        value={customerName}
                        onChange={(event) => {
                          setCustomerName(event.target.value)
                          setSaveError('')
                          setSaveMessage('')
                        }}
                        placeholder="Enter customer name"
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    className="predict-button"
                    onClick={handleSaveCustomer}
                    disabled={savingCustomer}
                  >
                    {savingCustomer
                      ? 'Saving Customer...'
                      : 'Save as Customer'}
                  </button>

                  {saveMessage && (
                    <p className="success-message">{saveMessage}</p>
                  )}

                  {saveError && (
                    <p className="error-message">{saveError}</p>
                  )}
                </div>
              )}
            </section>
          </>
        )}

        {/* Churn Prediction */}
        {activePage === 'Churn Prediction' && (
          <>
            <section className="welcome">
              <h2>Customer Churn Prediction</h2>
              <p>
                Evaluate the probability of a customer leaving Nile Connect.
              </p>
            </section>

            <section className="prediction-panel">
              <div className="prediction-heading">
                <div>
                  <h2>Customer Information</h2>
                  <p>
                    Enter customer details to predict churn risk.
                  </p>
                </div>
                <span className="chart-period">Logistic Regression</span>
              </div>

              <form onSubmit={handleChurnSubmit}>
                <div className="form-section">
                  <h3>Usage Information</h3>

                  <div className="form-grid">
                    {[
                      { name: 'age', label: 'Age', min: '18', max: '100' },
                      { name: 'tenure_months', label: 'Tenure (Months)', min: '0' },
                      { name: 'data_usage_gb', label: 'Data Usage (GB)', min: '0', step: '0.1' },
                      { name: 'voice_minutes', label: 'Voice Minutes', min: '0' },
                      { name: 'sms_count', label: 'SMS Count', min: '0' },
                      { name: 'num_services', label: 'Number of Services', min: '0' },
                      { name: 'support_calls', label: 'Support Calls', min: '0' },
                      { name: 'late_payments', label: 'Late Payments', min: '0' },
                      { name: 'monthly_bill_egp', label: 'Monthly Bill (EGP)', min: '0', step: '0.01' }
                    ].map((field) => (
                      <label className="form-field" key={field.name}>
                        {field.label}
                        <input
                          type="number"
                          name={field.name}
                          min={field.min}
                          max={field.max}
                          step={field.step || '1'}
                          value={formData[field.name]}
                          onChange={handleInputChange}
                          required
                        />
                      </label>
                    ))}
                  </div>

                  {prediction !== null && (
                    <p className="success-message">
                      Billing Prediction transferred:
                      {' '}{formatMoney(formData.monthly_bill_egp)}
                    </p>
                  )}
                </div>

                <CustomerProfileFields
                  formData={formData}
                  onChange={handleInputChange}
                />

                <button
                  className="predict-button"
                  type="submit"
                  disabled={churnLoading}
                >
                  {churnLoading
                    ? 'Analyzing Customer...'
                    : 'Predict Churn Risk'}
                </button>
              </form>

              {churnPrediction && (
                <div className="prediction-message">
                  <h3>Churn Prediction Successful</h3>
                  <p>Prediction Result</p>

                  <h2>
                    {churnPrediction.churn_prediction === 'Yes'
                      ? 'Customer At Risk'
                      : 'Customer Likely to Stay'}
                  </h2>

                  <p>Churn Probability</p>
                  <h2>{churnPrediction.risk_percentage}%</h2>

                  <p>
                    {churnPrediction.churn_prediction === 'Yes'
                      ? 'This customer may leave Nile Connect. Consider a retention offer.'
                      : 'This customer is predicted to remain with Nile Connect.'}
                  </p>
                </div>
              )}

              {churnError && (
                <div className="prediction-message">
                  <h3>Prediction Failed</h3>
                  <p>{churnError}</p>
                </div>
              )}
            </section>
          </>
        )}

        {/* Customer Segmentation */}
        {activePage === 'Customer Segmentation' && (
          <CustomerSegmentation />
        )}

        {/* Smart Bundles */}
        {activePage === 'Smart Bundles' && (
          <SmartBundles />
        )}

        {/* Model Performance */}
        {activePage === 'Model Performance' && (
          <>
            <section className="welcome">
              <h2>AI Model Evaluation</h2>
              <p>
                Recorded evaluation results of Nile Connect machine learning models.
              </p>
            </section>

            {/* Billing Regression */}
            <section className="content-panel">
              <div className="prediction-heading">
                <div>
                  <h2>Billing Regression Model</h2>
                  <p>Evaluation results on the regression test set.</p>
                </div>
                <span className="chart-period">Linear Regression</span>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <p>R² Score</p>
                  <h2>0.92196</h2>
                  <span>Coefficient of determination</span>
                </div>

                <div className="stat-card">
                  <p>MAE</p>
                  <h2>31.27</h2>
                  <span>EGP average absolute error</span>
                </div>

                <div className="stat-card">
                  <p>RMSE</p>
                  <h2>52.35</h2>
                  <span>EGP root mean squared error</span>
                </div>

                <div className="stat-card">
                  <p>MSE</p>
                  <h2>2740.64</h2>
                  <span>Mean squared error</span>
                </div>
              </div>
            </section>

            {/* Churn Classification */}
            <section className="content-panel">
              <div className="prediction-heading">
                <div>
                  <h2>Churn Classification Model</h2>
                  <p>Comparison of evaluated classification algorithms.</p>
                </div>
                <span className="chart-period">Best F1: Logistic Regression</span>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <p>Accuracy</p>
                  <h2>85.17%</h2>
                  <span>Correct predictions</span>
                </div>

                <div className="stat-card">
                  <p>Precision</p>
                  <h2>74.81%</h2>
                  <span>Positive prediction quality</span>
                </div>

                <div className="stat-card">
                  <p>Recall</p>
                  <h2>64.74%</h2>
                  <span>Detected churn customers</span>
                </div>

                <div className="stat-card">
                  <p>F1 Score</p>
                  <h2>69.42%</h2>
                  <span>Precision and recall balance</span>
                </div>
              </div>

              <div className="chart-panel" style={{ marginTop: '20px' }}>
                <div className="chart-header">
                  <div>
                    <h2>Model Comparison</h2>
                    <p>F1-score across evaluated algorithms.</p>
                  </div>
                </div>

                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={[
                        { name: 'Logistic Regression', score: 0.6942 },
                        { name: 'SVM', score: 0.6810 },
                        { name: 'XGBoost', score: 0.6619 },
                        { name: 'Random Forest', score: 0.6589 },
                        { name: 'Naive Bayes', score: 0.6345 },
                        { name: 'Decision Tree', score: 0.6149 }
                      ]}
                      layout="vertical"
                      margin={{ left: 25, right: 25 }}
                    >
                      <CartesianGrid
                        stroke="rgba(148, 163, 184, 0.16)"
                        strokeDasharray="3 3"
                      />

                      <XAxis
                        type="number"
                        domain={[0, 1]}
                        tick={axisTickStyle}
                      />

                      <YAxis
                        type="category"
                        dataKey="name"
                        width={130}
                        tick={axisTickStyle}
                      />

                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(value) => [
                          `${(value * 100).toFixed(2)}%`,
                          'F1 Score'
                        ]}
                      />

                      <Bar
                        dataKey="score"
                        fill="#7C3AED"
                        radius={[0, 7, 7, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>

            {/* Customer Segmentation */}
            <section className="content-panel">
              <div className="prediction-heading">
                <div>
                  <h2>Customer Segmentation</h2>
                  <p>Unsupervised learning evaluation results.</p>
                </div>
                <span className="chart-period">PCA + K-Means</span>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <p>Silhouette Score</p>
                  <h2>0.7320</h2>
                  <span>Cluster separation quality</span>
                </div>

                <div className="stat-card">
                  <p>Selected Clusters</p>
                  <h2>4</h2>
                  <span>Customer segments</span>
                </div>

                <div className="stat-card">
                  <p>PCA Components</p>
                  <h2>4</h2>
                  <span>Selected dimensions</span>
                </div>

                <div className="stat-card">
                  <p>Explained Variance</p>
                  <h2>89.3%</h2>
                  <span>Cumulative variance retained</span>
                </div>
              </div>

              <div className="content-panel">
                <h3>Segmentation Insight</h3>
                <p>
                  Cluster 4 contains 38 customers and has the highest observed
                  churn rate at 36.84%, making it an important segment for
                  customer retention analysis.
                </p>
              </div>
            </section>

            <section className="content-panel">
              <h2>Evaluation Notes</h2>
              <p>
                These metrics represent recorded model evaluation results from
                the training project. They are not recalculated dynamically
                from the current customer database.
              </p>
            </section>
          </>
        )}

      </main>
    </div>
  )
}

export default App
