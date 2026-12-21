// Based on https://github.com/webpack-contrib/worker-loader/tree/v2.0.0

module.exports.pitch = function (request) {
    this.cacheable(false);
    const callback = this.async();
    // Webpack 5 exposes EntryPlugin on the compiler. Webpack 4 uses SingleEntryPlugin.
    const webpack = this._compiler.webpack || require('webpack');
    const EntryPlugin = webpack.EntryPlugin || require('webpack/lib/SingleEntryPlugin');
    const compiler = this._compilation.createChildCompiler('extension worker', {
        filename: 'tw-extension-worker.js'
    });
    new EntryPlugin(this.context, `!!${request}`, 'extension worker').apply(compiler);
    compiler.runAsChild((err, entries, compilation) => {
        if (err) return callback(err);
        const file = Array.from(entries[0].files).find(name => name.endsWith('.js'));
        const source = `module.exports = ${JSON.stringify(compilation.assets[file].source())};`;
        for (const name of Object.keys(compilation.assets)) {
            // Webpack 5 added deleteAsset; Webpack 4 exposes assets as a plain object.
            if (typeof this._compilation.deleteAsset === 'function') {
                this._compilation.deleteAsset(name);
            } else {
                delete this._compilation.assets[name];
            }
        }
        return callback(null, source);
    });
};
