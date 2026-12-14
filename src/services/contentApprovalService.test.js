import { renderHook } from '@testing-library/react';
import { useAuth } from '../context/AuthContext';
import apiClient from './apiClient';
import { useContentApproval } from './contentApprovalService';

jest.mock('../context/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('axios', () => {
  const { dirname, join } = require('path');
  return require(join(dirname(require.resolve('axios/package.json')), 'dist/browser/axios.cjs'));
});

const originalAdapter = apiClient.defaults.adapter;

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter;
  localStorage.clear();
});

test('administrators save productions directly even when storage contains only a token', async () => {
  localStorage.setItem('userData', JSON.stringify({ token: 'test-token' }));
  useAuth.mockReturnValue({ isAdmin: () => true });
  const { result } = renderHook(useContentApproval);
  const submit = jest.fn().mockResolvedValue({ success: true });
  const production = { title: 'Spectacol', institution_id: 3 };

  await expect(result.current.handleFormSubmission('production', production, submit))
    .resolves.toEqual({ success: true });
  expect(submit).toHaveBeenCalledWith(production);
});

test('editor production updates send a bearer token and preserve the update target', async () => {
  localStorage.setItem('userData', JSON.stringify({ token: 'test-token' }));
  useAuth.mockReturnValue({ isAdmin: () => false });
  apiClient.defaults.adapter = jest.fn(async config => ({
    config,
    status: 201,
    data: { success: true, data: { id: 8 } }
  }));
  const { result } = renderHook(useContentApproval);
  const submit = jest.fn();
  const production = { title: 'Spectacol', institution_id: 3 };

  await expect(result.current.handleFormSubmission('production', production, submit, {
    metadata: { action: 'update', entity_id: 42 }
  })).resolves.toMatchObject({ status: 'pending_approval', approvalId: 8 });

  const [[request]] = apiClient.defaults.adapter.mock.calls;
  expect(request.url).toBe('/submit-for-approval');
  expect(request.headers.get('Authorization')).toBe('Bearer test-token');
  expect(JSON.parse(request.data)).toEqual({
    content_type: 'production',
    content_data: production,
    content_id: 42,
    is_update: true
  });
  expect(submit).not.toHaveBeenCalled();
});

test('gallery reads remain public while gallery mutations send the session token', async () => {
  localStorage.setItem('userData', JSON.stringify({ token: 'test-token' }));
  apiClient.defaults.adapter = jest.fn(async config => ({ config, status: 200, data: {} }));

  await apiClient.get('/images/gallery/person/3');
  await apiClient.delete('/images/gallery/image-id');

  const [[read], [remove]] = apiClient.defaults.adapter.mock.calls;
  expect(read.headers.has('Authorization')).toBe(false);
  expect(remove.headers.get('Authorization')).toBe('Bearer test-token');
});
