
import { Component, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-guide',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fixed inset-0 z-[100] bg-dark-bg/95 backdrop-blur-md flex items-center justify-center p-4 lg:p-8 animate-fade-in">
      <div class="bg-dark-surface border border-ephemeral/30 rounded-2xl w-full max-w-5xl h-full max-h-[90vh] shadow-2xl overflow-hidden flex flex-col">
        
        <!-- Header -->
        <header class="p-6 border-b border-dark-input bg-dark-bg flex justify-between items-center flex-shrink-0">
          <div class="flex items-center gap-3">
             <div class="w-10 h-10 bg-ephemeral rounded-full flex items-center justify-center text-white font-bold text-xl">?</div>
             <div>
               <h2 class="text-2xl font-bold text-white">iLing Operator's Manual</h2>
               <p class="text-sm text-gray-400">Protocol Overview & Architecture</p>
             </div>
          </div>
          <button (click)="close.emit()" class="text-gray-500 hover:text-white transition-colors p-2 rounded-full hover:bg-dark-surface">
            <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </header>

        <!-- Scrollable Content -->
        <div class="flex-1 overflow-y-auto p-6 lg:p-10 space-y-12 scroll-smooth">
          
          <!-- Introduction -->
          <section class="grid md:grid-cols-2 gap-8 items-center">
            <div class="space-y-4">
              <h3 class="text-ephemeral font-bold tracking-widest uppercase text-sm">Philosophy</h3>
              <h1 class="text-3xl lg:text-4xl font-bold text-white leading-tight">Speak Without Footprints</h1>
              <p class="text-gray-300 leading-relaxed text-lg">
                iLing is a hybrid <span class="text-white font-semibold">Delay-Tolerant Network (DTN)</span> messaging tool. It separates <strong>Identity</strong> (Your Keys) from <strong>Transport</strong> (The Internet, Bluetooth, or Sound).
              </p>
              <ul class="space-y-2 text-gray-400">
                <li class="flex items-center gap-2"><svg class="w-5 h-5 text-state-success" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg> <strong>Double Ratchet</strong> Encryption</li>
                <li class="flex items-center gap-2"><svg class="w-5 h-5 text-state-success" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg> <strong>Blind Drop</strong> Routing</li>
                <li class="flex items-center gap-2"><svg class="w-5 h-5 text-state-success" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg> <strong>Hardware</strong> Agnostic</li>
              </ul>
            </div>
            <div class="relative rounded-xl overflow-hidden border border-dark-input shadow-2xl group">
              <img src="https://picsum.photos/600/400?grayscale" alt="App Interface Concept" class="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-500">
              <div class="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-dark-bg to-transparent p-4">
                <p class="text-xs text-gray-400 text-center">Zero-Knowledge Architecture</p>
              </div>
            </div>
          </section>

          <hr class="border-dark-input">

          <!-- Technical Architecture: The Blind Drop -->
          <section class="space-y-6">
             <div class="flex items-center gap-2 mb-2">
                 <div class="h-px bg-ephemeral w-10"></div>
                 <h3 class="text-ephemeral font-bold tracking-widest uppercase text-sm">How Routing Works</h3>
             </div>
             <h2 class="text-2xl font-bold text-white">The "Blind Drop" Protocol</h2>
             
             <div class="grid md:grid-cols-2 gap-8">
                 <div class="bg-dark-bg p-6 rounded-xl border border-dark-input">
                     <h4 class="text-lg font-bold text-white mb-2">1. Identity ≠ Address</h4>
                     <p class="text-gray-400 text-sm leading-relaxed mb-4">
                        In traditional apps, your ID is a phone number (which is also an address). In iLing, your ID is a <strong>Public Key</strong>.
                     </p>
                     <p class="text-gray-400 text-sm leading-relaxed">
                        To send a message from Key A to Key B, we don't need to know <em>where</em> Key B is. We just need to drop the message in a place Key B can find it.
                     </p>
                 </div>
                 <div class="bg-dark-bg p-6 rounded-xl border border-dark-input">
                     <h4 class="text-lg font-bold text-white mb-2">2. Supabase Relay</h4>
                     <p class="text-gray-400 text-sm leading-relaxed mb-4">
                        We use a public "Dead Drop" database (e.g., Supabase Free Tier). The table schema is simple: <code>recipient_hash</code>, <code>encrypted_blob</code>, <code>ttl</code>.
                     </p>
                     <p class="text-gray-400 text-sm leading-relaxed">
                        <strong>Sender:</strong> Calculates <code>Hash(TargetKey)</code> and uploads the blob.
                        <br><strong>Receiver:</strong> Subscribes to rows where <code>recipient_hash == MyHash</code>.
                     </p>
                     <p class="text-xs text-ephemeral mt-2 font-mono">Server Knowledge: 0% (Sees only random hashes and blobs).</p>
                 </div>
             </div>
          </section>

          <hr class="border-dark-input">

          <!-- Transport Modes Deep Dive -->
          <section class="space-y-6">
            <h2 class="text-2xl font-bold text-white">Physical Transport Layers</h2>
            <p class="text-gray-300">iLing adapts the "Blind Drop" packet to whatever hardware you have available.</p>
            
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              
              <!-- Internet -->
              <div class="bg-dark-bg p-4 rounded-xl border border-dark-input hover:border-ephemeral transition-colors group">
                 <div class="w-10 h-10 rounded bg-ephemeral/10 flex items-center justify-center text-ephemeral mb-3 group-hover:bg-ephemeral group-hover:text-white transition-colors">
                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"></path></svg>
                 </div>
                 <h4 class="font-bold text-white mb-1">Web Relay</h4>
                 <p class="text-xs text-gray-400">Standard HTTPS. High bandwidth, low latency. Uses the Supabase Dead Drop.</p>
              </div>

              <!-- Bluetooth -->
              <div class="bg-dark-bg p-4 rounded-xl border border-dark-input hover:border-ephemeral transition-colors group">
                 <div class="w-10 h-10 rounded bg-ephemeral/10 flex items-center justify-center text-ephemeral mb-3 group-hover:bg-ephemeral group-hover:text-white transition-colors">
                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
                 </div>
                 <h4 class="font-bold text-white mb-1">BLE Mesh</h4>
                 <p class="text-xs text-gray-400">Flood routing. Devices re-broadcast packets. Range ~100m/hop. No internet required.</p>
              </div>

              <!-- Audio -->
              <div class="bg-dark-bg p-4 rounded-xl border border-dark-input hover:border-ephemeral transition-colors group">
                 <div class="w-10 h-10 rounded bg-ephemeral/10 flex items-center justify-center text-ephemeral mb-3 group-hover:bg-ephemeral group-hover:text-white transition-colors">
                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.536 8.464a5 5 0 000 7.072m-2.828-9.9a9 9 0 000 12.728M12 18.25v-12.5"></path></svg>
                 </div>
                 <h4 class="font-bold text-white mb-1">Audio Modem</h4>
                 <p class="text-xs text-gray-400">Encodes binary into ultrasonic frequencies (ASK/FSK). Air-gapped transfer.</p>
              </div>

              <!-- Satellite -->
              <div class="bg-dark-bg p-4 rounded-xl border border-dark-input hover:border-ephemeral transition-colors group">
                 <div class="w-10 h-10 rounded bg-ephemeral/10 flex items-center justify-center text-ephemeral mb-3 group-hover:bg-ephemeral group-hover:text-white transition-colors">
                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.384-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"></path></svg>
                 </div>
                 <h4 class="font-bold text-white mb-1">Sat-Link</h4>
                 <p class="text-xs text-gray-400">Uses WebSerial API to drive hardware modems (RockBLOCK 9603). Global coverage.</p>
              </div>
            </div>

            <!-- Sat Link Deep Dive -->
            <div class="bg-black/30 p-4 rounded-lg border border-dark-input mt-4 flex gap-4">
                 <div class="flex-shrink-0 pt-1">
                     <svg class="w-5 h-5 text-state-warning" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                 </div>
                 <div>
                     <h5 class="text-white font-bold text-sm">Hardware Requirement: Sat-Link</h5>
                     <p class="text-xs text-gray-400 mt-1 leading-relaxed">
                        To use Sat-Link, you must connect a <strong>RockBLOCK 9603 (Iridium)</strong> modem via USB. iLing uses the browser's <code>navigator.serial</code> API to send AT Commands directly to the modem, bypassing the need for a local driver or server. 
                     </p>
                     <p class="text-xs text-gray-400 mt-1">
                        <strong>Data Path:</strong> Browser -> Modem -> Satellite -> Ground Station -> Webhook -> Supabase DB.
                     </p>
                 </div>
            </div>
          </section>

          <hr class="border-dark-input">

          <!-- Security: Verification -->
          <section>
            <h2 class="text-2xl font-bold text-white mb-6">Identity Verification</h2>
            <div class="bg-dark-surface/50 p-6 rounded-xl border border-dark-input flex flex-col md:flex-row gap-6">
              <div class="flex-1 space-y-4">
                <p class="text-gray-300">
                  Because iLing is serverless and P2P, there is no central "Phone Book" to verify users. You must perform a <strong>Manual Handshake</strong>.
                </p>
                <div class="bg-black/40 p-4 rounded border border-dashed border-ephemeral/50">
                   <h5 class="text-xs uppercase text-gray-500 mb-2">Visual Fingerprint</h5>
                   <div class="font-mono text-lg space-x-2">
                     <span class="text-blue-400 font-bold">8A2F</span>
                     <span class="text-green-400 font-bold">99C1</span>
                     <span class="text-red-400 font-bold">B4D2</span>
                     <span class="text-purple-400 font-bold">X7Y1</span>
                   </div>
                </div>
                <p class="text-sm text-gray-400">
                  <span class="text-white font-bold">The Process:</span>
                  <br>1. Meet in person or use a separate trusted channel (Signal/PGP).
                  <br>2. Compare the <strong>Safety Numbers</strong> (Fingerprint).
                  <br>3. If they match, click the Shield icon to mark them as <strong>Verified</strong>.
                </p>
              </div>
              <div class="w-full md:w-1/3 flex items-center justify-center relative">
                 <img src="https://picsum.photos/400/500" class="rounded-xl w-full h-auto object-cover border-2 border-ephemeral shadow-2xl" alt="Verification Process">
                 <div class="absolute bottom-4 bg-black/80 text-white text-xs px-3 py-1 rounded-full backdrop-blur-sm">QR Handshake</div>
              </div>
            </div>
          </section>

          <!-- Footer -->
          <div class="text-center pt-10 pb-4">
             <button (click)="close.emit()" class="px-8 py-3 bg-ephemeral hover:bg-ephemeral-dark text-white font-bold rounded-xl shadow-lg shadow-ephemeral/20 transition-all transform hover:scale-105">
               Close Guide & Enter
             </button>
          </div>

        </div>
      </div>
    </div>
  `
})
export class GuideComponent {
  close = output<void>();
}
