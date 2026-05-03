import React, { useEffect, useState, useRef } from 'react'
import axios from 'axios'
import { io } from 'socket.io-client'
import Modal from './Modal'

const CATEGORIES = ['ID Card', 'Phone', 'Wallet', 'Laptop', 'Others']

export default function Dashboard({ user, onLogout }) {
  const [socket, setSocket] = useState(null)
  const [subs, setSubs] = useState([])
  const [notifications, setNotifications] = useState([])
  const categoryRef = useRef(CATEGORIES[0])
  const [modal, setModal] = useState({ isOpen: false, title: '', message: '', type: 'info', showCancel: false, onConfirm: null })

  useEffect(() => {
    const s = io('/', { path: '/' })
    setSocket(s)

    s.on('connect', () => {
      // restore subscriptions
      s.emit('subscribe', subs)
    })

    s.on('found-item', (item) => {
      setNotifications((n) => [{ type: 'match', item, ts: Date.now() }, ...n])
    })

    s.on('found-item-all', (item) => {
      setNotifications((n) => [{ type: 'all', item, ts: Date.now() }, ...n])
    })

    return () => s.disconnect()
  }, [])

  useEffect(() => {
    if (socket) socket.emit('subscribe', subs)
  }, [subs, socket])

  async function report(type) {
    const payload = {
      itemName: `${type} example`,
      category: categoryRef.current,
      location: 'Campus Gate',
      description: `${type} reported by ${user.srn || 'unknown'}`,
      reportedBy: user.srn || 'anonymous'
    }
    try {
      const url = type === 'Found' ? '/api/found' : '/api/lost'
      await axios.post(url, payload)
      setModal({ isOpen: true, title: 'Success', message: `${type} submitted`, type: 'success' })
    } catch (err) {
      setModal({ isOpen: true, title: 'Error', message: 'Failed to submit', type: 'error' })
    }
  }

  return (
    <div className="space-y-4">
      <Modal
        isOpen={modal.isOpen}
        onClose={() => setModal({ ...modal, isOpen: false })}
        title={modal.title}
        message={modal.message}
        type={modal.type}
        showCancel={modal.showCancel}
        onConfirm={modal.onConfirm}
      />
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm text-gray-600">Signed in as</div>
          <div className="font-medium">{user.name || user.srn}</div>
        </div>
        <div>
          <button onClick={onLogout} className="px-3 py-1 border rounded">Logout</button>
        </div>
      </div>

      <div className="bg-white p-4 rounded shadow space-y-3">
        <div className="flex items-center gap-2">
          <label className="text-sm">Subscribe categories:</label>
          <select onChange={(e) => (categoryRef.current = e.target.value)} className="border rounded p-1">
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button onClick={() => setSubs((s) => Array.from(new Set([...s, categoryRef.current])))} className="px-2 py-1 bg-green-600 text-white rounded">Add</button>
        </div>
        <div className="text-sm">Subscribed: {subs.join(', ') || 'None'}</div>
      </div>

      <div className="bg-white p-4 rounded shadow space-y-3">
        <div className="flex gap-2">
          <select onChange={(e) => (categoryRef.current = e.target.value)} className="border rounded p-1">
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button onClick={() => report('Found')} className="px-3 py-1 bg-blue-600 text-white rounded">Report Found</button>
          <button onClick={() => report('Lost')} className="px-3 py-1 bg-yellow-500 rounded">Report Lost</button>
        </div>
      </div>

      <div className="bg-white p-4 rounded shadow">
        <h3 className="font-medium mb-2">Notifications</h3>
        <ul className="space-y-2">
          {notifications.map((n, idx) => (
            <li key={idx} className="border p-2 rounded">
              <div className="text-sm text-gray-600">{n.type} — {new Date(n.ts).toLocaleTimeString()}</div>
              <div className="font-medium">{n.item.itemName} — {n.item.category}</div>
              <div className="text-sm">{n.item.location}</div>
            </li>
          ))}
          {notifications.length === 0 && <li className="text-sm text-gray-500">No notifications yet</li>}
        </ul>
      </div>
    </div>
  )
}
