
import { useEffect, useState } from 'react'

const API = 'http://127.0.0.1:8000'

const emptyForm = {
  customer_name: '',
  age: '',
  gender: 'Male',
  governorate: 'Cairo',
  tenure_months: '',
  contract_type: 'Monthly',
  plan: 'Basic',
  payment_method: 'Credit card',
  device_type: 'Android',
  has_home_internet: 'Yes',
  data_usage_gb: '',
  voice_minutes: '',
  sms_count: '0',
  num_services: '1',
  support_calls: '0',
  late_payments: '0',
  monthly_bill_egp: ''
}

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

function CustomersManagement({ onCustomersChanged }) {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)

  const loadCustomers = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${API}/customers`)

      if (!response.ok) {
        throw new Error('Could not load customers.')
      }

      const data = await response.json()
      setCustomers(data)
    } catch (err) {
      setError(
        err.message === 'Failed to fetch'
          ? 'Cannot connect to the backend.'
          : err.message
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCustomers()
  }, [])

  const handleChange = (event) => {
    const { name, value } = event.target

    setForm((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
    setShowForm(false)
  }

  const startEdit = (customer) => {
    const updatedForm = {}

    Object.keys(emptyForm).forEach((key) => {
      updatedForm[key] = customer[key] ?? emptyForm[key]
    })

    setForm(updatedForm)
    setEditingId(customer.id)
    setShowForm(true)
    setMessage('')
    setError('')
  }

  const preparePayload = () => {
    const payload = { ...form }

    numericFields.forEach((field) => {
      payload[field] =
        payload[field] === '' ? null : Number(payload[field])
    })

    return payload
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    setSaving(true)
    setError('')
    setMessage('')

    try {
      const isEditing = editingId !== null

      const response = await fetch(
        isEditing
          ? `${API}/customers/${editingId}`
          : `${API}/customers`,
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(preparePayload())
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          typeof data.detail === 'string'
            ? data.detail
            : JSON.stringify(data.detail || 'Operation failed.')
        )
      }

      setMessage(
        isEditing
          ? 'Customer updated successfully.'
          : 'Customer added successfully.'
      )

      resetForm()

      await loadCustomers()

      // Notify App.jsx to refresh Overview analytics
      if (onCustomersChanged) {
        await onCustomersChanged()
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const deleteCustomer = async (customer) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${customer.customer_name}?`
    )

    if (!confirmed) return

    setError('')
    setMessage('')

    try {
      const response = await fetch(
        `${API}/customers/${customer.id}`,
        { method: 'DELETE' }
      )

      if (!response.ok) {
        const data = await response.json()
        throw new Error(data.detail || 'Could not delete customer.')
      }

      setMessage('Customer deleted successfully.')

      await loadCustomers()

      // Notify App.jsx to refresh Overview analytics
      if (onCustomersChanged) {
        await onCustomersChanged()
      }
    } catch (err) {
      setError(err.message)
    }
  }

  const fields = [
    { name: 'customer_name', label: 'Customer Name', type: 'text' },
    { name: 'age', label: 'Age', type: 'number' },
    { name: 'tenure_months', label: 'Tenure (Months)', type: 'number' },
    { name: 'data_usage_gb', label: 'Data Usage (GB)', type: 'number' },
    { name: 'voice_minutes', label: 'Voice Minutes', type: 'number' },
    { name: 'sms_count', label: 'SMS Count', type: 'number' },
    { name: 'num_services', label: 'Number of Services', type: 'number' },
    { name: 'support_calls', label: 'Support Calls', type: 'number' },
    { name: 'late_payments', label: 'Late Payments', type: 'number' },
    { name: 'monthly_bill_egp', label: 'Monthly Bill (EGP)', type: 'number' }
  ]

  const selectFields = [
    {
      name: 'gender',
      label: 'Gender',
      options: ['Male', 'Female']
    },
    {
      name: 'governorate',
      label: 'Governorate',
      options: [
        'Cairo', 'Giza', 'Assiut', 'Aswan',
        'Beni Suef', 'Dakahlia', 'Gharbia',
        'Minya', 'Sharqia'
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
      options: ['Cash at store', 'Credit card', 'Mobile wallet']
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

  return (
    <>
      <section className="welcome">
        <h2>Customer Database</h2>
        <p>Manage your Nile Connect customers and their information.</p>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <p>Total Customers</p>
          <h2>{customers.length}</h2>
          <span>Registered customers</span>
        </div>

        <div className="stat-card">
          <p>Database Status</p>
          <h2>{loading ? '...' : error ? 'Error' : 'Active'}</h2>
          <span>Backend connection</span>
        </div>
      </section>

      <section className="content-panel">
        <div className="prediction-heading">
          <div>
            <h2>All Customers</h2>
            <p>View, add, update, and delete customer records.</p>
          </div>

          <button
            className="predict-button"
            type="button"
            onClick={() => {
              resetForm()
              setError('')
              setMessage('')
              setShowForm(true)
            }}
          >
            + Add Customer
          </button>
        </div>

        {message && <p className="success-message">{message}</p>}
        {error && <p className="error-message">{error}</p>}

        {loading ? (
          <p>Loading customers...</p>
        ) : (
          <div style={{ overflowX: 'auto', marginTop: '20px' }}>
            <table className="customers-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Governorate</th>
                  <th>Plan</th>
                  <th>Monthly Bill</th>
                  <th>Tenure</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan="7">No customers found.</td>
                  </tr>
                ) : (
                  customers.map((customer) => (
                    <tr key={customer.id}>
                      <td>{customer.id}</td>
                      <td>{customer.customer_name}</td>
                      <td>{customer.governorate || '-'}</td>
                      <td>{customer.plan || '-'}</td>
                      <td>
                        {customer.monthly_bill_egp == null
                          ? '-'
                          : `EGP ${Number(customer.monthly_bill_egp).toFixed(2)}`}
                      </td>
                      <td>{customer.tenure_months} months</td>
                      <td>
                        <div className="customer-actions">
                          <button
                            type="button"
                            className="edit-button"
                            onClick={() => startEdit(customer)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="delete-button"
                            onClick={() => deleteCustomer(customer)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        <button
          type="button"
          className="refresh-button"
          onClick={loadCustomers}
          disabled={loading}
        >
          Refresh Customers
        </button>
      </section>

      {showForm && (
        <section className="prediction-panel">
          <div className="prediction-heading">
            <div>
              <h2>{editingId ? 'Edit Customer' : 'Add New Customer'}</h2>
              <p>Enter the customer information below.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-section">
              <h3>Customer Information</h3>

              <div className="form-grid">
                {fields.map((field) => (
                  <label className="form-field" key={field.name}>
                    {field.label}

                    <input
                      type={field.type}
                      name={field.name}
                      value={form[field.name]}
                      onChange={handleChange}
                      min={field.type === 'number' ? '0' : undefined}
                      step={
                        field.name === 'data_usage_gb' ||
                        field.name === 'monthly_bill_egp'
                          ? '0.01'
                          : undefined
                      }
                      required={[
                        'customer_name',
                        'age',
                        'tenure_months',
                        'data_usage_gb',
                        'voice_minutes'
                      ].includes(field.name)}
                    />
                  </label>
                ))}

                {selectFields.map((field) => (
                  <label className="form-field" key={field.name}>
                    {field.label}

                    <select
                      name={field.name}
                      value={form[field.name]}
                      onChange={handleChange}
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

            <div className="customer-actions">
              <button
                className="predict-button"
                type="submit"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Save Changes'
                    : 'Add Customer'}
              </button>

              <button
                className="refresh-button"
                type="button"
                onClick={resetForm}
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}
    </>
  )
}

export default CustomersManagement
