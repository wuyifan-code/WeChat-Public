import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  buildAndroidPackagingCommands,
  classifyViewportMode,
  detectRuntimePlatform,
  isVirtualKeyboardOpen,
  validateCapacitorAndroidConfig,
} from './mobileLayout.ts';

test('classifies phone, tablet/foldable, and desktop viewports accurately', () => {
  assert.equal(classifyViewportMode(375), 'phone');
  assert.equal(classifyViewportMode(390), 'phone');
  assert.equal(classifyViewportMode(767), 'phone');
  assert.equal(classifyViewportMode(768), 'tablet');
  assert.equal(classifyViewportMode(820), 'tablet');
  assert.equal(classifyViewportMode(1023), 'tablet');
  assert.equal(classifyViewportMode(1024), 'desktop');
  assert.equal(classifyViewportMode(1440), 'desktop');
});

test('detects virtual keyboard opening on Android viewports without false positives', () => {
  // Normal 844px phone with browser bar change (small delta)
  assert.equal(isVirtualKeyboardOpen(844, 790), false);
  // Soft keyboard takes ~300px on 844px phone
  assert.equal(isVirtualKeyboardOpen(844, 520), true);
  // Invalid dimensions never crash
  assert.equal(isVirtualKeyboardOpen(0, 0), false);
});

test('detects Android WebView, iOS Safari, and Desktop runtime platforms', () => {
  const webview = detectRuntimePlatform(
    'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36',
    false
  );
  assert.equal(webview.os, 'android');
  assert.equal(webview.isAndroidWebView, true);

  const ios = detectRuntimePlatform(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1',
    false
  );
  assert.equal(ios.os, 'ios');
  assert.equal(ios.isAndroidWebView, false);
  assert.ok(ios.canInstallAsPwaHint.includes('添加到主屏幕'));
});

test('validates repository capacitor.config.json and generates clean Android CLI commands', () => {
  const raw = fs.readFileSync(path.resolve(process.cwd(), 'capacitor.config.json'), 'utf8');
  const parsed = JSON.parse(raw);
  const check = validateCapacitorAndroidConfig(parsed);
  assert.equal(check.valid, true, `Unexpected Capacitor config issues: ${check.issues.join(', ')}`);

  const badCheck = validateCapacitorAndroidConfig({ appId: 'invalid', appName: '', webDir: '' });
  assert.equal(badCheck.valid, false);
  assert.ok(badCheck.issues.length >= 3);

  const cmds = buildAndroidPackagingCommands('https://mojian.example.com/');
  assert.ok(cmds.capacitor.includes('npx cap add android'));
  assert.ok(cmds.twa.includes('https://mojian.example.com/manifest.webmanifest'));
});
