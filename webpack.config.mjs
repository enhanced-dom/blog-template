import path from 'node:path'
import { configFactory as babelConfigFactory } from '@enhanced-dom/babel'
import webpackConfigFactory from '@enhanced-dom/webpack'

const { StyleStrategy } = webpackConfigFactory.loaders

export default (env = {}, argv = {}) => {
  const isProduction = argv.mode === 'production'
  const publicPath = '/'
  const babelConfig = babelConfigFactory()
  const embed = isProduction && !env.analyzeBundle

  return {
    mode: isProduction ? 'production' : 'development',
    entry: { bundle: ['./src/index.tsx'] },
    output: {
      filename: 'bundle-[contenthash].js',
      publicPath,
      path: path.resolve(import.meta.dirname, './dist'),
      clean: isProduction,
    },
    devtool: isProduction ? false : 'inline-source-map',
    resolve: {
      modules: ['./node_modules', path.resolve('./node_modules')],
      extensions: ['.tsx', '.ts', '.json', '.js', '.jsx', '.mdx'],
    },
    optimization: {
      concatenateModules: isProduction && !env.analyzeBundle,
      minimize: isProduction,
      emitOnErrors: !isProduction,
    },
    module: {
      rules: [
        {
          test: /\.tsx?$/,
          exclude: /node_modules/,
          use: webpackConfigFactory.loaders.babelConfigFactory({ babel: babelConfig }),
        },
        {
          test: /\.pcss$/,
          use: webpackConfigFactory.loaders.styleConfigFactory({
            strategy: StyleStrategy.EXTRACT,
            sourceMap: !isProduction,
            parser: 'postcss',
            typedStyles: true,
            modules: true,
          }),
        },
        {
          test: /\.css$/,
          use: webpackConfigFactory.loaders.styleConfigFactory({
            strategy: StyleStrategy.EXTRACT,
            sourceMap: !isProduction,
            parser: 'postcss',
            typedStyles: false,
          }),
        },
        {
          test: /\.mdx?$/,
          use: webpackConfigFactory.loaders.markdownConfigFactory({ babel: babelConfig, useProvider: true }),
        },
        {
          test: webpackConfigFactory.loaders.assetExtensions(),
          type: embed ? 'asset/inline' : 'asset/resource',
        },
        {
          test: /\.jsx?$/,
          include: /@enhanced-dom|gatsby-theme-waves|gatsby-theme-blog/,
          // these packages are "type": "module", which makes webpack treat default imports of CJS deps strictly
          // (e.g. react-card-flip resolves to { default } instead of the component)
          type: 'javascript/auto',
          use: webpackConfigFactory.loaders.babelConfigFactory({ babel: babelConfig }),
        },
      ].concat(isProduction ? [] : [{ test: /\.jsx?$/, loader: 'source-map-loader', enforce: 'pre', include: /@enhanced-dom/ }]),
    },
    plugins: [
      ...webpackConfigFactory.plugins.htmlConfigFactory({
        embed,
        html: {
          minify: isProduction,
          title: 'Blog',
          favicon: './src/template.favicon.png',
        },
      }),
    ]
      .concat(isProduction ? webpackConfigFactory.plugins.terserConfigFactory({ embed: true, enableSourcemaps: false }) : [])
      .concat(env.analyzeBundle ? webpackConfigFactory.plugins.bundleAnalyzerConfigFactory() : [])
      .concat(webpackConfigFactory.plugins.cssConfigFactory()),
    devServer: { historyApiFallback: true, port: 3000 },
  }
}
