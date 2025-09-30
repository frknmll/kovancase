"use client";
import { useEffect, useState } from 'react';
import { Button, Input, Select, Modal, Table, Tag, message } from 'antd';

interface Webhook {
  id: string;
  name: string;
  url: string;
  events: string[];
  secret?: string;
  deliveries?: Delivery[];
}

interface Delivery {
  id: string;
  event: string;
  httpStatus?: number;
  errorMessage?: string;
  deliveredAt?: string;
}

const EVENT_OPTIONS = [
  { value: 'item.rejected', label: 'Item Rejected' },
  { value: 'item.approved', label: 'Item Approved' },
  { value: 'item.requires_changes', label: 'Item Requires Changes' },
];

export default function WebhooksPage() {
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Webhook | null>(null);
  const [form, setForm] = useState<{
    name: string;
    url: string;
    events: string[];
    secret: string;
  }>({
    name: '',
    url: '',
    events: [],
    secret: '',
  });

  useEffect(() => {
    fetchWebhooks();
  }, []);

  async function fetchWebhooks() {
    setLoading(true);
    const res = await fetch('/api/webhooks');
    const data = await res.json();
    setWebhooks(Array.isArray(data) ? data : []);
    setLoading(false);
  }

  function openModal(webhook?: Webhook) {
    if (webhook) {
      setEditing(webhook);
      setForm({
        name: webhook.name,
        url: webhook.url,
        events: webhook.events,
        secret: webhook.secret || '',
      });
    } else {
      setEditing(null);
      setForm({ name: '', url: '', events: [], secret: '' });
    }
    setModalOpen(true);
  }

  async function handleSave() {
    if (!form.name || !form.url || form.events.length === 0) {
      message.error('Name, URL ve en az bir event gerekli');
      return;
    }
    setLoading(true);
    const method = editing ? 'PUT' : 'POST';
    const body = editing ? { ...form, id: editing.id } : form;
    const res = await fetch('/api/webhooks', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      message.success('Webhook kaydedildi');
      setModalOpen(false);
      fetchWebhooks();
    } else {
      message.error('Webhook kaydedilemedi');
    }
    setLoading(false);
  }

  async function handleDelete(id: string) {
    setLoading(true);
    const res = await fetch('/api/webhooks', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      message.success('Webhook silindi');
      fetchWebhooks();
    } else {
      message.error('Webhook silinemedi');
    }
    setLoading(false);
  }

  return (
    <div className="max-w-3xl mx-auto py-8">
      <h1 className="text-2xl font-bold mb-4">Webhook Yönetimi</h1>
      <Button type="primary" onClick={() => openModal()} className="mb-4">Yeni Webhook Ekle</Button>
      <Table
        dataSource={webhooks}
        rowKey="id"
        loading={loading}
        pagination={false}
        columns={[
          { title: 'Ad', dataIndex: 'name' },
          { title: 'URL', dataIndex: 'url' },
          { title: 'Eventler', dataIndex: 'events', render: (events: string[]) => events.map(e => <Tag key={e}>{e}</Tag>) },
          { title: 'Teslimatlar', dataIndex: 'deliveries', render: (deliveries?: Delivery[]) => (
            <div>
              {deliveries?.slice(0, 3).map(d => (
                <div key={d.id} className="text-xs">
                  <span>{d.event}</span>
                  {d.httpStatus && <span className="ml-2">Status: {d.httpStatus}</span>}
                  {d.errorMessage && <span className="ml-2 text-red-500">Hata: {d.errorMessage}</span>}
                  {d.deliveredAt && <span className="ml-2">{new Date(d.deliveredAt).toLocaleString()}</span>}
                </div>
              ))}
            </div>
          ) },
          {
            title: 'İşlemler',
            render: (_: unknown, webhook: Webhook) => (
              <>
                <Button size="small" onClick={() => openModal(webhook)} className="mr-2">Düzenle</Button>
                <Button size="small" danger onClick={() => handleDelete(webhook.id)}>Sil</Button>
              </>
            ),
          },
        ]}
      />
      <Modal
        title={editing ? 'Webhook Düzenle' : 'Yeni Webhook'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        onOk={handleSave}
        okText="Kaydet"
        confirmLoading={loading}
      >
        <div className="space-y-4">
          <Input
            placeholder="Ad"
            value={form.name}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, name: e.target.value }))}
          />
          <Input
            placeholder="URL"
            value={form.url}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, url: e.target.value }))}
          />
          <Select
            mode="multiple"
            placeholder="Eventler"
            value={form.events}
            onChange={(events: string[]) => setForm(f => ({ ...f, events }))}
            options={EVENT_OPTIONS}
            style={{ width: '100%' }}
          />
          <Input.Password
            placeholder="Gizli anahtar (opsiyonel)"
            value={form.secret}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, secret: e.target.value }))}
          />
        </div>
      </Modal>
    </div>
  );
}
