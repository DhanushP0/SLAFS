import React, { useState, useEffect } from 'react'
import axios from 'axios'
import Modal from './Modal'

const API_URL = 'http://localhost:4000'
const CATEGORIES = ['Electronics', 'Clothing', 'Accessories', 'Books', 'Documents', 'Keys', 'Other']

export default function ReceptionistPage({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('all-items')
  const [lostItems, setLostItems] = useState([])
  const [foundItems, setFoundItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showReportForm, setShowReportForm] = useState(false)
  const [formType, setFormType] = useState('found')
  const [formData, setFormData] = useState({
    itemName: '',
    category: 'Electronics',
    location: '',
    description: ''
  })
  const [searchTerm, setSearchTerm] = useState('')
  const [modal, setModal] = useState({ isOpen: false, title: '', message: '', type: 'info', showCancel: false, onConfirm: null })

  // Fetch items
  useEffect(() => {
    const fetchItems = async () => {
      try {
        setLoading(true)
        const [lostRes, foundRes] = await Promise.all([
          axios.get(`${API_URL}/items/lost`),
          axios.get(`${API_URL}/items/found`)
        ])
        setLostItems(lostRes.data)
        setFoundItems(foundRes.data)
        setError(null)
      } catch (err) {
        setError('Failed to fetch items')
        console.error(err)
      } finally {
        setLoading(false)
      }
    }

    fetchItems()
  }, [])

  // Handle report form submission
  const handleReportItem = async (e) => {
    e.preventDefault()
    try {
      const newItem = {
        ...formData,
        reportedBy: user.srn,
        type: formType
      }
      const res = await axios.post(`${API_URL}/items/create`, newItem)

      if (formType === 'found') {
        setFoundItems([res.data.item, ...foundItems])
      } else {
        setLostItems([res.data.item, ...lostItems])
      }

      setFormData({ itemName: '', category: 'Electronics', location: '', description: '' })
      setShowReportForm(false)
      setModal({ isOpen: true, title: 'Success', message: `${formType === 'found' ? 'Found' : 'Lost'} item reported successfully!`, type: 'success' })
    } catch (err) {
      setModal({ isOpen: true, title: 'Error', message: 'Failed to report item', type: 'error' })
      console.error(err)
    }
  }

  // Filter items based on search
  const filteredLostItems = lostItems.filter(item =>
    item.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.location.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const filteredFoundItems = foundItems.filter(item =>
    item.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.location.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Claim/Resolve an item
  const handleClaimItem = async (id, type) => {
    setModal({
      isOpen: true,
      title: 'Confirm',
      message: 'Mark this item as claimed?',
      type: 'info',
      showCancel: true,
      onConfirm: async () => {
        try {
          await axios.post(`${API_URL}/claims/create`, {
            itemId: id,
            claimedBy: 'Receptionist-' + user.srn,
            itemType: type
          })

          if (type === 'found') {
            setFoundItems(foundItems.map(item =>
              item._id === id ? { ...item, status: 'claimed' } : item
            ))
          } else {
            setLostItems(lostItems.map(item =>
              item._id === id ? { ...item, status: 'claimed' } : item
            ))
          }

          setModal({ isOpen: true, title: 'Success', message: 'Item marked as claimed', type: 'success' })
        } catch (err) {
          setModal({ isOpen: true, title: 'Error', message: 'Failed to update item', type: 'error' })
          console.error(err)
        }
      }
    })
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Modal
        isOpen={modal.isOpen}
        onClose={() => setModal({ ...modal, isOpen: false })}
        title={modal.title}
        message={modal.message}
        type={modal.type}
        showCancel={modal.showCancel}
        onConfirm={modal.onConfirm}
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="bg-white rounded border border-gray-300 p-4 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">
                Receptionist Dashboard
              </h1>
              <p className="text-gray-600 mt-1 text-sm">Manage lost and found items</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="px-3 py-2 bg-gray-100 rounded text-gray-700 text-sm">
                {user.srn}
              </div>
              <button
                onClick={onLogout}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-50 border border-red-300 rounded">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white p-4 rounded border border-gray-300">
            <div>
              <p className="text-sm text-gray-600 mb-1">Open Lost Items</p>
              <p className="text-2xl font-bold text-yellow-600">{lostItems.filter(i => i.status === 'open').length}</p>
            </div>
          </div>
          <div className="bg-white p-4 rounded border border-gray-300">
            <div>
              <p className="text-sm text-gray-600 mb-1">Open Found Items</p>
              <p className="text-2xl font-bold text-blue-600">{foundItems.filter(i => i.status === 'open').length}</p>
            </div>
          </div>
          <div className="bg-white p-4 rounded border border-gray-300">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Items</p>
              <p className="text-2xl font-bold text-green-600">{lostItems.length + foundItems.length}</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded border border-gray-300 mb-4 overflow-hidden">
          <div className="flex gap-1 p-1 bg-gray-100">
            <button
              onClick={() => setActiveTab('all-items')}
              className={`flex-1 px-4 py-2 font-medium rounded text-sm ${
                activeTab === 'all-items'
                  ? 'bg-green-600 text-white'
                  : 'text-gray-700 hover:bg-gray-200'
              }`}
            >
              All Items
            </button>
            <button
              onClick={() => setActiveTab('report-item')}
              className={`flex-1 px-4 py-2 font-medium rounded text-sm ${
                activeTab === 'report-item'
                  ? 'bg-green-600 text-white'
                  : 'text-gray-700 hover:bg-gray-200'
              }`}
            >
              + Report Item
            </button>
          </div>
        </div>

        {/* All Items Tab */}
        {activeTab === 'all-items' && (
          <div>
            <div className="mb-4">
              <input
                type="text"
                placeholder="Search items by name, category, or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded focus:outline-none focus:border-green-500 bg-white"
              />
            </div>

            {loading ? (
              <div className="text-center py-8">
                <p className="text-gray-500">Loading...</p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Lost Items Section */}
                <div>
                  <h2 className="text-lg font-bold mb-3 text-gray-800">
                    Lost Items ({filteredLostItems.length})
                  </h2>
                  {filteredLostItems.length === 0 ? (
                    <div className="text-center py-8 bg-white rounded border border-gray-300">
                      <p className="text-gray-500">No lost items found</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {filteredLostItems.map(item => (
                        <div key={item._id} className="bg-white rounded border-l-4 border-red-500 border border-gray-300 p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <h3 className="text-lg font-bold text-gray-800 mb-2">{item.itemName}</h3>
                              <div className="flex flex-wrap gap-2 mb-2">
                                <span className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs">
                                  {item.category}
                                </span>
                                <span className={`px-2 py-1 rounded text-xs text-white ${
                                  item.status === 'open' ? 'bg-yellow-500' : 'bg-green-500'
                                }`}>
                                  {item.status}
                                </span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="space-y-1 mb-3 text-sm text-gray-600">
                            <div>Location: {item.location}</div>
                            <div>Reported by: {item.reportedBy}</div>
                            {item.description && (
                              <p>{item.description}</p>
                            )}
                          </div>
                          
                          <p className="text-xs text-gray-400 mb-3">Reported: {new Date(item.createdAt).toLocaleString()}</p>
                          {item.status === 'open' && (
                            <button
                              onClick={() => handleClaimItem(item._id, 'lost')}
                              className="w-full px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded font-medium"
                            >
                              Mark as Resolved
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Found Items Section */}
                <div>
                  <h2 className="text-lg font-bold mb-3 text-gray-800">
                    Found Items ({filteredFoundItems.length})
                  </h2>
                  {filteredFoundItems.length === 0 ? (
                    <div className="text-center py-8 bg-white rounded border border-gray-300">
                      <p className="text-gray-500">No found items</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {filteredFoundItems.map(item => (
                        <div key={item._id} className="bg-white rounded border-l-4 border-green-500 border border-gray-300 p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <h3 className="text-lg font-bold text-gray-800 mb-2">{item.itemName}</h3>
                              <div className="flex flex-wrap gap-2 mb-2">
                                <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs">
                                  {item.category}
                                </span>
                                <span className={`px-2 py-1 rounded text-xs text-white ${
                                  item.status === 'open' ? 'bg-yellow-500' : 'bg-green-500'
                                }`}>
                                  {item.status}
                                </span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="space-y-1 mb-3 text-sm text-gray-600">
                            <div>Location: {item.location}</div>
                            <div>Reported by: {item.reportedBy}</div>
                            {item.description && (
                              <p>{item.description}</p>
                            )}
                          </div>
                          
                          <p className="text-xs text-gray-400 mb-3">Found: {new Date(item.createdAt).toLocaleString()}</p>
                          {item.status === 'open' && (
                            <button
                              onClick={() => handleClaimItem(item._id, 'found')}
                              className="w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-medium"
                            >
                              Mark as Handed Over
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Report Item Tab */}
        {activeTab === 'report-item' && (
          <div>
            <div className="max-w-2xl mx-auto">
              <div className="bg-white rounded border border-gray-300 p-5">
                <div className="flex gap-2 mb-4">
                  <button
                    onClick={() => setFormType('found')}
                    className={`flex-1 px-4 py-2 font-medium rounded text-sm ${
                      formType === 'found'
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Found Item
                  </button>
                  <button
                    onClick={() => setFormType('lost')}
                    className={`flex-1 px-4 py-2 font-medium rounded text-sm ${
                      formType === 'lost'
                        ? 'bg-red-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Lost Item Report
                  </button>
                </div>

                <h3 className="text-lg font-bold mb-4 text-gray-800">
                  Report a {formType === 'found' ? 'Found' : 'Lost'} Item
                </h3>
                <form onSubmit={handleReportItem} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-1 text-gray-700">Item Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.itemName}
                      onChange={(e) => setFormData({ ...formData, itemName: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-green-500"
                      placeholder="e.g., Black Wallet, Blue Jacket"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1 text-gray-700">Category *</label>
                      <select
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-green-500"
                      >
                        {CATEGORIES.map(cat => <option key={cat}>{cat}</option>)}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1 text-gray-700">Location {formType === 'found' ? 'Found' : 'Lost'} *</label>
                      <input
                        type="text"
                        required
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-green-500"
                        placeholder="e.g., Library, Cafeteria"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1 text-gray-700">Description (Optional)</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:border-green-500"
                      rows="4"
                      placeholder="Additional details about the item..."
                    />
                  </div>

                  <button
                    type="submit"
                    className={`w-full px-4 py-2 rounded text-white font-medium ${
                      formType === 'found'
                        ? 'bg-green-600 hover:bg-green-700'
                        : 'bg-red-600 hover:bg-red-700'
                    }`}
                  >
                    Report {formType === 'found' ? 'Found' : 'Lost'} Item
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
