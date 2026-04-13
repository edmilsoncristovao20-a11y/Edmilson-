import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Terminal, 
  Settings, 
  Code, 
  Activity, 
  Server, 
  Cpu, 
  Globe, 
  Lock, 
  Copy, 
  Check,
  ChevronRight,
  AlertCircle,
  ArrowRightLeft,
  Wifi
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---
type Section = 'dashboard' | 'config' | 'setup' | 'code';

interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'warning';
}

// --- Constants ---
const CLIENT_CODE = `import os
import socket
import select
from pytun import TunTapDevice
from cryptography.fernet import Fernet

# CONFIGURAÇÕES - Mude para o IP do seu servidor
SERVER_IP = '{{SERVER_IP}}'
SERVER_PORT = {{SERVER_PORT}}
KEY = b'{{KEY}}'
cipher = Fernet(KEY)

def start_client():
    tun = TunTapDevice(name="vpn_cli")
    tun.addr = '10.8.0.2'
    tun.netmask = '255.255.255.0'
    tun.mtu = 1400
    tun.up()

    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    print(f"[*] Cliente VPN conectado ao servidor {SERVER_IP}")

    try:
        while True:
            read_fds, _, _ = select.select([sock, tun], [], [])
            for fd in read_fds:
                if fd is tun:
                    packet = os.read(tun.fileno(), 2048)
                    encrypted_packet = cipher.encrypt(packet)
                    sock.sendto(encrypted_packet, (SERVER_IP, SERVER_PORT))
                elif fd is sock:
                    data, addr = sock.recvfrom(2048)
                    try:
                        decrypted_data = cipher.decrypt(data)
                        os.write(tun.fileno(), decrypted_data)
                    except: continue
    except KeyboardInterrupt:
        print("\\n[!] Encerrando cliente...")
    finally:
        tun.down()
        sock.close()

if __name__ == "__main__":
    start_client()`;

const SERVER_CODE = `import os
import socket
import select
from pytun import TunTapDevice
from cryptography.fernet import Fernet

# CONFIGURAÇÕES
BIND_IP = '0.0.0.0'
PORT = {{SERVER_PORT}}
KEY = b'{{KEY}}'
cipher = Fernet(KEY)

def start_server():
    tun = TunTapDevice(name="vpn_srv")
    tun.addr = '10.8.0.1'
    tun.netmask = '255.255.255.0'
    tun.mtu = 1400
    tun.up()

    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    sock.bind((BIND_IP, PORT))
    print(f"[*] Servidor VPN iniciado em {BIND_IP}:{PORT}")

    client_addr = None
    try:
        while True:
            read_fds, _, _ = select.select([sock, tun], [], [])
            for fd in read_fds:
                if fd is sock:
                    data, addr = sock.recvfrom(2048)
                    client_addr = addr 
                    try:
                        decrypted_data = cipher.decrypt(data)
                        os.write(tun.fileno(), decrypted_data)
                    except: continue
                elif fd is tun:
                    packet = os.read(tun.fileno(), 2048)
                    if client_addr:
                        encrypted_packet = cipher.encrypt(packet)
                        sock.sendto(encrypted_packet, client_addr)
    except KeyboardInterrupt:
        print("\\n[!] Encerrando servidor...")
    finally:
        tun.down()
        sock.close()

if __name__ == "__main__":
    start_server()`;

// --- Components ---

const SidebarItem = ({ 
  icon: Icon, 
  label, 
  active, 
  onClick 
}: { 
  icon: any, 
  label: string, 
  active: boolean, 
  onClick: () => void 
}) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group ${
      active 
        ? 'bg-vpn-accent/10 text-vpn-accent border border-vpn-accent/20' 
        : 'text-vpn-muted hover:text-vpn-text hover:bg-white/5'
    }`}
  >
    <Icon size={20} className={active ? 'text-vpn-accent' : 'group-hover:text-vpn-text'} />
    <span className="font-medium">{label}</span>
    {active && (
      <motion.div 
        layoutId="active-indicator"
        className="ml-auto w-1.5 h-1.5 rounded-full bg-vpn-accent shadow-[0_0_8px_rgba(0,255,0,0.6)]"
      />
    )}
  </button>
);

const StatCard = ({ icon: Icon, label, value, subvalue, trend }: any) => (
  <div className="bg-vpn-card border border-vpn-border p-5 rounded-xl">
    <div className="flex justify-between items-start mb-4">
      <div className="p-2 bg-white/5 rounded-lg">
        <Icon size={20} className="text-vpn-accent" />
      </div>
      {trend && (
        <span className={`text-xs font-mono ${trend.startsWith('+') ? 'text-vpn-accent' : 'text-red-500'}`}>
          {trend}
        </span>
      )}
    </div>
    <div className="space-y-1">
      <p className="text-vpn-muted text-xs uppercase tracking-wider font-semibold">{label}</p>
      <h3 className="text-2xl font-mono font-bold text-vpn-text">{value}</h3>
      {subvalue && <p className="text-vpn-muted text-xs font-mono">{subvalue}</p>}
    </div>
  </div>
);

const CodeBlock = ({ code, language }: { code: string, language: string }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group">
      <div className="absolute top-4 right-4 z-10">
        <button
          onClick={handleCopy}
          className="p-2 bg-vpn-bg/80 border border-vpn-border rounded-lg text-vpn-muted hover:text-vpn-accent hover:border-vpn-accent transition-all"
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
        </button>
      </div>
      <pre className="bg-vpn-bg border border-vpn-border p-6 rounded-xl overflow-x-auto font-mono text-sm leading-relaxed text-vpn-text/90">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export default function App() {
  const [activeSection, setActiveSection] = useState<Section>('dashboard');
  const [serverIp, setServerIp] = useState('1.2.3.4');
  const [serverPort, setServerPort] = useState('56789');
  const [vpnKey, setVpnKey] = useState('u7_3_v8X8H-7_f0X-6-5-4-3-2-1-0_abcdefg=');
  const [isConnecting, setIsConnecting] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [throughput, setThroughput] = useState({ up: '0 KB/s', down: '0 KB/s' });

  // Simulate logs and throughput
  useEffect(() => {
    if (!isConnected) return;

    const interval = setInterval(() => {
      const up = (Math.random() * 50).toFixed(1);
      const down = (Math.random() * 200).toFixed(1);
      setThroughput({ up: `${up} KB/s`, down: `${down} KB/s` });

      if (Math.random() > 0.8) {
        const messages = [
          "Packet routed: 10.8.0.2 -> 8.8.8.8",
          "Encrypted tunnel stable",
          "Handshake refreshed",
          "MTU check: 1400 bytes",
          "Heartbeat received from 10.8.0.1"
        ];
        addLog(messages[Math.floor(Math.random() * messages.length)], 'info');
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [isConnected]);

  const addLog = (message: string, type: LogEntry['type'] = 'info') => {
    const newLog: LogEntry = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toLocaleTimeString(),
      message,
      type
    };
    setLogs(prev => [newLog, ...prev].slice(0, 50));
  };

  const handleConnect = () => {
    if (isConnected) {
      setIsConnected(false);
      addLog("VPN Disconnected", 'warning');
      return;
    }

    setIsConnecting(true);
    addLog("Initializing TUN interface vpn_cli...", 'info');
    
    setTimeout(() => {
      addLog("Interface vpn_cli (10.8.0.2) is UP", 'success');
      addLog(`Connecting to ${serverIp}:${serverPort}...`, 'info');
      
      setTimeout(() => {
        addLog("Handshake successful. Tunnel established.", 'success');
        setIsConnecting(false);
        setIsConnected(true);
      }, 1500);
    }, 1000);
  };

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard 
                icon={Shield} 
                label="Status" 
                value={isConnected ? "SECURE" : isConnecting ? "CONNECTING" : "DISCONNECTED"} 
                subvalue={isConnected ? "Encrypted Tunnel Active" : "No active session"}
              />
              <StatCard 
                icon={ArrowRightLeft} 
                label="Throughput" 
                value={throughput.down} 
                subvalue={`Upload: ${throughput.up}`}
                trend={isConnected ? "+12%" : undefined}
              />
              <StatCard 
                icon={Server} 
                label="Remote Server" 
                value={serverIp} 
                subvalue={`Port: ${serverPort}`}
              />
              <StatCard 
                icon={Activity} 
                label="Uptime" 
                value={isConnected ? "00:12:45" : "00:00:00"} 
                subvalue="Current Session"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                {/* Connection Control */}
                <div className="bg-vpn-card border border-vpn-border rounded-xl p-6 relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-8 opacity-5">
                    <Shield size={120} />
                  </div>
                  <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                      <h2 className="text-xl font-bold mb-2">VPN Tunnel Control</h2>
                      <p className="text-vpn-muted text-sm max-w-md">
                        Establish a secure, encrypted UDP tunnel using Fernet cryptography. 
                        Ensure your server is running and the key matches.
                      </p>
                    </div>
                    <button
                      onClick={handleConnect}
                      disabled={isConnecting}
                      className={`px-8 py-3 rounded-lg font-bold transition-all duration-300 flex items-center gap-2 ${
                        isConnected 
                          ? 'bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500 hover:text-white' 
                          : 'bg-vpn-accent text-vpn-bg hover:shadow-[0_0_20px_rgba(0,255,0,0.4)] disabled:opacity-50'
                      }`}
                    >
                      {isConnecting ? (
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                        >
                          <Activity size={20} />
                        </motion.div>
                      ) : isConnected ? (
                        <Lock size={20} />
                      ) : (
                        <Wifi size={20} />
                      )}
                      {isConnecting ? "Connecting..." : isConnected ? "Disconnect" : "Connect Now"}
                    </button>
                  </div>
                </div>

                {/* Terminal Logs */}
                <div className="bg-vpn-card border border-vpn-border rounded-xl flex flex-col h-[400px]">
                  <div className="px-4 py-3 border-bottom border-vpn-border flex items-center justify-between bg-white/5 rounded-t-xl">
                    <div className="flex items-center gap-2">
                      <Terminal size={16} className="text-vpn-accent" />
                      <span className="text-xs font-mono font-bold uppercase tracking-widest">System Logs</span>
                    </div>
                    <div className="flex gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-500/50" />
                      <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/50" />
                      <div className="w-2.5 h-2.5 rounded-full bg-green-500/50" />
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 font-mono text-sm space-y-2">
                    {logs.length === 0 && (
                      <p className="text-vpn-muted italic">Waiting for connection activity...</p>
                    )}
                    {logs.map(log => (
                      <div key={log.id} className="flex gap-3 animate-in fade-in slide-in-from-left-2 duration-300">
                        <span className="text-vpn-muted shrink-0">[{log.timestamp}]</span>
                        <span className={
                          log.type === 'success' ? 'text-vpn-accent' : 
                          log.type === 'error' ? 'text-red-500' : 
                          log.type === 'warning' ? 'text-yellow-500' : 
                          'text-vpn-text'
                        }>
                          {log.message}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                {/* Network Topology */}
                <div className="bg-vpn-card border border-vpn-border rounded-xl p-6">
                  <h3 className="text-sm font-bold uppercase tracking-widest mb-6 flex items-center gap-2">
                    <Globe size={16} className="text-vpn-accent" />
                    Topology
                  </h3>
                  <div className="flex flex-col items-center gap-8 py-4">
                    <div className="flex flex-col items-center gap-2">
                      <div className={`p-4 rounded-full border-2 transition-all duration-500 ${isConnected ? 'border-vpn-accent bg-vpn-accent/10 shadow-[0_0_15px_rgba(0,255,0,0.2)]' : 'border-vpn-border bg-white/5'}`}>
                        <Cpu size={32} className={isConnected ? 'text-vpn-accent' : 'text-vpn-muted'} />
                      </div>
                      <span className="text-xs font-mono">Local Client</span>
                      <span className="text-[10px] text-vpn-muted">10.8.0.2</span>
                    </div>
                    
                    <div className="relative h-12 w-0.5 bg-vpn-border">
                      {isConnected && (
                        <motion.div 
                          animate={{ top: ['0%', '100%'] }}
                          transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                          className="absolute left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-vpn-accent shadow-[0_0_8px_rgba(0,255,0,0.8)]"
                        />
                      )}
                    </div>

                    <div className="flex flex-col items-center gap-2">
                      <div className={`p-4 rounded-full border-2 transition-all duration-500 ${isConnected ? 'border-vpn-accent bg-vpn-accent/10 shadow-[0_0_15px_rgba(0,255,0,0.2)]' : 'border-vpn-border bg-white/5'}`}>
                        <Server size={32} className={isConnected ? 'text-vpn-accent' : 'text-vpn-muted'} />
                      </div>
                      <span className="text-xs font-mono">Remote Server</span>
                      <span className="text-[10px] text-vpn-muted">10.8.0.1</span>
                    </div>
                  </div>
                </div>

                {/* Quick Info */}
                <div className="bg-vpn-card border border-vpn-border rounded-xl p-6">
                  <h3 className="text-sm font-bold uppercase tracking-widest mb-4">Security Specs</h3>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-vpn-muted">Encryption</span>
                      <span className="text-xs font-mono text-vpn-accent">Fernet (AES-128)</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-vpn-muted">Protocol</span>
                      <span className="text-xs font-mono text-vpn-accent">UDP</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-vpn-muted">MTU</span>
                      <span className="text-xs font-mono text-vpn-accent">1400 bytes</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        );
      case 'config':
        return (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="max-w-2xl space-y-8"
          >
            <div className="bg-vpn-card border border-vpn-border rounded-xl p-8 space-y-6">
              <div className="flex items-center gap-3 mb-4">
                <Settings className="text-vpn-accent" />
                <h2 className="text-2xl font-bold">Tunnel Configuration</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-vpn-muted">Server IP Address</label>
                  <input 
                    type="text" 
                    value={serverIp}
                    onChange={(e) => setServerIp(e.target.value)}
                    className="w-full bg-vpn-bg border border-vpn-border rounded-lg px-4 py-3 font-mono focus:outline-none focus:border-vpn-accent transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-vpn-muted">Server Port</label>
                  <input 
                    type="text" 
                    value={serverPort}
                    onChange={(e) => setServerPort(e.target.value)}
                    className="w-full bg-vpn-bg border border-vpn-border rounded-lg px-4 py-3 font-mono focus:outline-none focus:border-vpn-accent transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-widest text-vpn-muted">Encryption Key (Fernet)</label>
                <div className="relative">
                  <input 
                    type="text" 
                    value={vpnKey}
                    onChange={(e) => setVpnKey(e.target.value)}
                    className="w-full bg-vpn-bg border border-vpn-border rounded-lg px-4 py-3 font-mono focus:outline-none focus:border-vpn-accent transition-colors pr-12"
                  />
                  <Lock className="absolute right-4 top-1/2 -translate-y-1/2 text-vpn-muted" size={18} />
                </div>
                <p className="text-[10px] text-vpn-muted italic">
                  * This key must be identical on both client and server.
                </p>
              </div>

              <div className="pt-4">
                <button 
                  onClick={() => addLog("Configuration saved", 'success')}
                  className="bg-vpn-accent text-vpn-bg px-6 py-2 rounded-lg font-bold hover:shadow-[0_0_15px_rgba(0,255,0,0.3)] transition-all"
                >
                  Save Changes
                </button>
              </div>
            </div>

            <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-xl p-6 flex gap-4">
              <AlertCircle className="text-yellow-500 shrink-0" />
              <div>
                <h4 className="text-yellow-500 font-bold text-sm mb-1">Security Warning</h4>
                <p className="text-xs text-vpn-muted leading-relaxed">
                  Never share your encryption key. The Fernet protocol provides strong encryption, but its security 
                  depends entirely on the secrecy of the key. If the key is compromised, all traffic can be decrypted.
                </p>
              </div>
            </div>
          </motion.div>
        );
      case 'setup':
        return (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-8"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-vpn-card border border-vpn-border rounded-xl p-8 space-y-6">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-vpn-accent/10 flex items-center justify-center text-vpn-accent text-sm">1</div>
                  Server Setup
                </h3>
                <div className="space-y-4">
                  <p className="text-sm text-vpn-muted">Run these commands on your remote server to enable packet forwarding and NAT:</p>
                  <CodeBlock 
                    language="bash" 
                    code={`# 1. Ativa o encaminhamento de pacotes no kernel\nsudo sysctl -w net.ipv4.ip_forward=1\n\n# 2. Ativa o NAT para mascarar o IP da VPN\nsudo iptables -t nat -A POSTROUTING -s 10.8.0.0/24 -o eth0 -j MASQUERADE`} 
                  />
                </div>
              </div>

              <div className="bg-vpn-card border border-vpn-border rounded-xl p-8 space-y-6">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-vpn-accent/10 flex items-center justify-center text-vpn-accent text-sm">2</div>
                  Client Routing
                </h3>
                <div className="space-y-4">
                  <p className="text-sm text-vpn-muted">On the client machine, route specific traffic through the VPN tunnel:</p>
                  <CodeBlock 
                    language="bash" 
                    code={`# Redireciona o tráfego de um IP específico (ex: Google DNS)\nsudo route add -host 8.8.8.8 dev vpn_cli\n\n# Teste a conexão\nping 8.8.8.8`} 
                  />
                </div>
              </div>
            </div>

            <div className="bg-vpn-card border border-vpn-border rounded-xl p-8">
              <h3 className="text-xl font-bold mb-6">Dependencies</h3>
              <div className="flex flex-wrap gap-4">
                <div className="px-4 py-2 bg-white/5 border border-vpn-border rounded-lg flex items-center gap-2">
                  <span className="text-xs font-mono">python-pytun</span>
                </div>
                <div className="px-4 py-2 bg-white/5 border border-vpn-border rounded-lg flex items-center gap-2">
                  <span className="text-xs font-mono">cryptography</span>
                </div>
              </div>
              <div className="mt-6">
                <CodeBlock language="bash" code="pip install python-pytun cryptography" />
              </div>
            </div>
          </motion.div>
        );
      case 'code':
        return (
          <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-8"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <Code className="text-vpn-accent" />
                  client.py
                </h3>
              </div>
              <CodeBlock 
                language="python" 
                code={CLIENT_CODE
                  .replace('{{SERVER_IP}}', serverIp)
                  .replace('{{SERVER_PORT}}', serverPort)
                  .replace('{{KEY}}', vpnKey)} 
              />
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <Code className="text-vpn-accent" />
                  server.py
                </h3>
              </div>
              <CodeBlock 
                language="python" 
                code={SERVER_CODE
                  .replace('{{SERVER_PORT}}', serverPort)
                  .replace('{{KEY}}', vpnKey)} 
              />
            </div>
          </motion.div>
        );
    }
  };

  return (
    <div className="min-h-screen flex bg-vpn-bg text-vpn-text overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 border-r border-vpn-border bg-vpn-card/50 backdrop-blur-xl flex flex-col hidden md:flex">
        <div className="p-6 flex items-center gap-3 border-b border-vpn-border">
          <div className="w-10 h-10 rounded-xl bg-vpn-accent flex items-center justify-center shadow-[0_0_15px_rgba(0,255,0,0.3)]">
            <Shield size={24} className="text-vpn-bg" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight">PyVPN</h1>
            <p className="text-[10px] text-vpn-muted uppercase tracking-widest font-bold">Control Center</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <SidebarItem 
            icon={Activity} 
            label="Dashboard" 
            active={activeSection === 'dashboard'} 
            onClick={() => setActiveSection('dashboard')} 
          />
          <SidebarItem 
            icon={Settings} 
            label="Configuration" 
            active={activeSection === 'config'} 
            onClick={() => setActiveSection('config')} 
          />
          <SidebarItem 
            icon={Terminal} 
            label="Setup Guide" 
            active={activeSection === 'setup'} 
            onClick={() => setActiveSection('setup')} 
          />
          <SidebarItem 
            icon={Code} 
            label="Source Code" 
            active={activeSection === 'code'} 
            onClick={() => setActiveSection('code')} 
          />
        </nav>

        <div className="p-6 border-t border-vpn-border">
          <div className="bg-white/5 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-vpn-muted uppercase tracking-wider">System Health</span>
              <div className="w-2 h-2 rounded-full bg-vpn-accent animate-pulse" />
            </div>
            <div className="w-full h-1 bg-vpn-border rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: '85%' }}
                className="h-full bg-vpn-accent"
              />
            </div>
            <p className="text-[10px] text-vpn-muted">All systems operational</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 border-b border-vpn-border bg-vpn-card/30 backdrop-blur-md flex items-center justify-between px-8">
          <div className="flex items-center gap-2 text-vpn-muted text-sm">
            <span>PyVPN</span>
            <ChevronRight size={14} />
            <span className="text-vpn-text capitalize">{activeSection}</span>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-full border border-vpn-border">
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-vpn-accent' : 'bg-red-500'}`} />
              <span className="text-[10px] font-bold uppercase tracking-wider">
                {isConnected ? 'Tunnel Active' : 'Tunnel Offline'}
              </span>
            </div>
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-vpn-accent to-emerald-600 flex items-center justify-center text-vpn-bg font-bold text-xs">
              EC
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-6xl mx-auto">
            <AnimatePresence mode="wait">
              {renderSection()}
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );
}
