// Utilitas pemilihan & pergantian perangkat kamera (Webcam / Kamera Depan-Belakang HP)

export const CAMERA_STORAGE_KEY = 'absensi_camera_device_id';

export function getSavedCameraId() {
  try {
    return localStorage.getItem(CAMERA_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveCameraId(deviceId) {
  try {
    if (deviceId) {
      localStorage.setItem(CAMERA_STORAGE_KEY, deviceId);
    } else {
      localStorage.removeItem(CAMERA_STORAGE_KEY);
    }
  } catch {}
}

export async function listVideoCameras() {
  try {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
      return [];
    }
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices
      .filter(d => d.kind === 'videoinput')
      .map((d, idx) => ({
        deviceId: d.deviceId,
        label: d.label || `Kamera ${idx + 1}`,
      }));
  } catch {
    return [];
  }
}

export function buildVideoConstraints(deviceId, width = 640, height = 480, facingMode = 'user') {
  if (deviceId) {
    return {
      deviceId: { exact: deviceId },
      width: { ideal: width },
      height: { ideal: height },
    };
  }
  return {
    facingMode,
    width: { ideal: width },
    height: { ideal: height },
  };
}
