/**
 * Inline C# loaded into PowerShell via Add-Type. Declares the User32 P/Invoke
 * signatures DeskFlow needs to enumerate, move, resize, and change the state of
 * windows belonging to other processes. Kept as one shared fragment so every
 * script in windowManager.ts compiles the identical type (PowerShell caches
 * Add-Type by content within a session, but each script here is a fresh process).
 */
export const WIN32_TOOLKIT_CSHARP = `
using System;
using System.Text;
using System.Runtime.InteropServices;
using System.Collections.Generic;

public class DeskFlowWin32 {
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern int GetWindowTextLength(IntPtr hWnd);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsZoomed(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
  [DllImport("user32.dll")] public static extern IntPtr GetAncestor(IntPtr hwnd, uint gaFlags);
  [DllImport("user32.dll")] public static extern IntPtr GetShellWindow();
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern int GetWindowLong(IntPtr hWnd, int nIndex);

  public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }

  public static List<IntPtr> TopLevelWindows() {
    var list = new List<IntPtr>();
    EnumWindows(delegate (IntPtr hWnd, IntPtr lParam) {
      list.Add(hWnd);
      return true;
    }, IntPtr.Zero);
    return list;
  }

  public static string GetTitle(IntPtr hWnd) {
    int len = GetWindowTextLength(hWnd);
    if (len == 0) return "";
    var sb = new StringBuilder(len + 1);
    GetWindowText(hWnd, sb, sb.Capacity);
    return sb.ToString();
  }
}
`

export const GA_ROOT = 2
export const GWL_EXSTYLE = -20
export const WS_EX_TOOLWINDOW = 0x00000080

export const SW_HIDE = 0
export const SW_NORMAL = 1
export const SW_MAXIMIZE = 3
export const SW_MINIMIZE = 6
export const SW_RESTORE = 9

export const SWP_NOZORDER = 0x0004
export const SWP_NOACTIVATE = 0x0010
export const SWP_SHOWWINDOW = 0x0040
