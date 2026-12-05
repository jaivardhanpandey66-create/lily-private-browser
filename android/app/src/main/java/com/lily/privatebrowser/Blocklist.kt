package com.lily.privatebrowser

object Blocklist {
    private val blocked = setOf(
        // Advertising networks
        "doubleclick.net",
        "googleadservices.com",
        "googlesyndication.com",
        "adservice.google.com",
        "adnxs.com",
        "rubiconproject.com",
        "pubmatic.com",
        "openx.net",
        "casalemedia.com",
        "adsrvr.org",
        "bidswitch.net",
        "33across.com",
        "smartadserver.com",
        "moatads.com",
        "amazon-adsystem.com",
        "advertising.com",
        "yieldmo.com",
        "sharethrough.com",
        "teads.tv",
        "spotxchange.com",
        "tremorhub.com",
        "innovid.com",
        "serving-sys.com",
        "media.net",
        "revcontent.com",
        "mgid.com",
        "zedo.com",
        "exoclick.com",
        "juicyads.com",
        "propellerads.com",
        "popads.net",
        "adcash.com",

        // Analytics / session replay
        "google-analytics.com",
        "googletagmanager.com",
        "googletagservices.com",
        "scorecardresearch.com",
        "quantserve.com",
        "hotjar.com",
        "hotjar.io",
        "mixpanel.com",
        "cdn.mxpnl.com",
        "segment.io",
        "segment.com",
        "amplitude.com",
        "fullstory.com",
        "heap.io",
        "heapanalytics.com",
        "newrelic.com",
        "nr-data.net",
        "statcounter.com",
        "chartbeat.com",
        "chartbeat.net",
        "clicktale.net",
        "inspectlet.com",
        "luckyorange.com",
        "mouseflow.com",
        "crazyegg.com",
        "clarity.ms",
        "plausible.io",
        "matomo.cloud",
        "optimizely.com",
        "vwo.com",
        "kissmetrics.com",
        "kissmetricshq.com",

        // Social / pixel trackers
        "connect.facebook.net",
        "pixel.facebook.com",
        "analytics.twitter.com",
        "static.ads-twitter.com",
        "analytics.tiktok.com",
        "px.ads.linkedin.com",
        "snap.licdn.com",
        "batch.com",
        "branch.io",
        "appsflyer.com",
        "adjust.com",
        "kochava.com",
        "mparticle.com",
        "onesignal.com",

        // Marketing / profiling
        "criteo.com",
        "criteo.net",
        "taboola.com",
        "outbrain.com",
        "demdex.net",
        "omtrdc.net",
        "everesttech.net",
        "rlcdn.com",
        "agkn.com",
        "bluekai.com",
        "krxd.net",
        "liveramp.com",
        "tapad.com",
        "exelator.com",
        "adsymptotic.com",
        "sitescout.com",
        "turn.com",
        "mathtag.com",
        "simpli.fi",
        "zeotap.com"
    )

    fun isBlocked(hostname: String?): Boolean {
        var host = hostname?.lowercase()?.trimEnd('.') ?: return false
        if (host.startsWith("www.")) host = host.substring(4)
        while (true) {
            if (blocked.contains(host)) return true
            val dot = host.indexOf('.')
            if (dot == -1) return false
            host = host.substring(dot + 1)
        }
    }
}
