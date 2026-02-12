'use client'

import { useState, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { FiPlus, FiTrendingUp, FiFileText, FiImage, FiDownload, FiRefreshCw, FiSearch, FiFilter, FiCalendar, FiCheck, FiAlertCircle } from 'react-icons/fi'

// Theme configuration
const THEME_VARS = {
  '--background': '30 40% 98%',
  '--foreground': '20 40% 10%',
  '--card': '30 40% 96%',
  '--card-foreground': '20 40% 10%',
  '--primary': '24 95% 53%',
  '--primary-foreground': '30 40% 98%',
  '--secondary': '30 35% 92%',
  '--secondary-foreground': '20 40% 15%',
  '--accent': '12 80% 50%',
  '--accent-foreground': '30 40% 98%',
  '--muted': '30 30% 90%',
  '--muted-foreground': '20 25% 45%',
  '--border': '30 35% 88%',
  '--input': '30 30% 80%',
  '--ring': '24 95% 53%',
  '--sidebar-background': '30 38% 95%',
  '--sidebar-foreground': '20 40% 10%',
  '--sidebar-border': '30 35% 88%',
  '--sidebar-primary': '24 95% 53%',
  '--sidebar-accent': '30 35% 90%',
  '--radius': '0.875rem',
} as React.CSSProperties

// TypeScript interfaces from response schemas
interface ContentWriterResponse {
  content_type: string
  headline: string
  body: string
  cta: string
  platform_variations: {
    twitter: string
    linkedin: string
    instagram: string
    facebook: string
  }
  word_count: number
  tone: string
  key_messages: string[]
}

interface SEOAnalystResponse {
  primary_keywords: string[]
  secondary_keywords: string[]
  meta_title: string
  meta_description: string
  heading_structure: {
    h1: string
    h2_suggestions: string[]
    h3_suggestions: string[]
  }
  readability_score: number
  keyword_density: number
  seo_score: number
  recommendations: string[]
  content_improvements: string[]
  search_intent_match: string
}

interface GraphicsGeneratorResponse {
  graphic_type: string
  platform: string
  dimensions: string
  design_elements: string[]
  text_overlay: string
  color_scheme: string[]
  style: string
  usage_notes: string
}

interface MarketingCoordinatorResponse {
  campaign_name: string
  campaign_summary: string
  content_deliverables: {
    blog_posts: number
    social_captions: number
    emails: number
    ad_copy: number
  }
  seo_optimization: {
    keywords_targeted: number
    seo_score_average: number
    meta_assets_created: number
  }
  visual_assets: {
    social_graphics: number
    blog_headers: number
    promotional_banners: number
  }
  total_assets_created: number
  campaign_readiness: string
  next_steps: string[]
  sub_agent_coordination: {
    content_writer_status: string
    seo_analyst_status: string
    graphics_generator_status: string
  }
}

interface ArtifactFile {
  file_url: string
}

interface Campaign {
  id: string
  name: string
  date: string
  type: string
  status: string
  thumbnail?: string
  contentData?: ContentWriterResponse
  seoData?: SEOAnalystResponse
  graphicsData?: GraphicsGeneratorResponse
  coordinatorData?: MarketingCoordinatorResponse
  images?: string[]
}

// Agent IDs
const MARKETING_COORDINATOR_ID = '698d73efb60f90ba9b01555c'
const CONTENT_WRITER_ID = '698d73a569a3b061a3965a66'
const SEO_ANALYST_ID = '698d73ba2b01b217a1400905'
const GRAPHICS_GENERATOR_ID = '698d73d0d004c59bab083a48'

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm leading-relaxed">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

export default function Home() {
  const [currentScreen, setCurrentScreen] = useState<'dashboard' | 'creator' | 'history'>('dashboard')
  const [sampleDataMode, setSampleDataMode] = useState(false)
  const [campaigns, setCampaigns] = useState<Campaign[]>([])

  // Campaign Creator state
  const [topic, setTopic] = useState('')
  const [contentType, setContentType] = useState('blog_post')
  const [targetAudience, setTargetAudience] = useState('')
  const [keywords, setKeywords] = useState('')
  const [brandNotes, setBrandNotes] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Results state
  const [contentResult, setContentResult] = useState<ContentWriterResponse | null>(null)
  const [seoResult, setSeoResult] = useState<SEOAnalystResponse | null>(null)
  const [graphicsResult, setGraphicsResult] = useState<GraphicsGeneratorResponse | null>(null)
  const [coordinatorResult, setCoordinatorResult] = useState<MarketingCoordinatorResponse | null>(null)
  const [generatedImages, setGeneratedImages] = useState<string[]>([])

  // History filters
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState('all')
  const [expandedCampaignId, setExpandedCampaignId] = useState<string | null>(null)

  // Load sample data
  useEffect(() => {
    if (sampleDataMode) {
      setTopic('Q3 Product Launch - Revolutionary Productivity App')
      setContentType('blog_post')
      setTargetAudience('Tech professionals, startup founders, and remote workers aged 25-45')
      setKeywords('productivity, innovation, workflow automation, efficiency')
      setBrandNotes('Professional, forward-thinking, empowering tone. Focus on transforming work culture.')

      // Sample campaigns
      const sampleCampaigns: Campaign[] = [
        {
          id: '1',
          name: 'Q3 Product Launch Campaign',
          date: '2026-02-10',
          type: 'Blog Post',
          status: 'Complete',
          thumbnail: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&h=300&fit=crop',
        },
        {
          id: '2',
          name: 'Holiday Season Email Series',
          date: '2026-02-08',
          type: 'Email',
          status: 'Complete',
          thumbnail: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=400&h=300&fit=crop',
        },
        {
          id: '3',
          name: 'Social Media Brand Awareness',
          date: '2026-02-05',
          type: 'Social Media',
          status: 'Complete',
          thumbnail: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=400&h=300&fit=crop',
        },
      ]
      setCampaigns(sampleCampaigns)
    } else {
      setTopic('')
      setContentType('blog_post')
      setTargetAudience('')
      setKeywords('')
      setBrandNotes('')
      setCampaigns([])
    }
  }, [sampleDataMode])

  const handleGenerateCampaign = async () => {
    if (!topic || !targetAudience || !keywords) {
      alert('Please fill in all required fields')
      return
    }

    setIsGenerating(true)
    setActiveAgentId(MARKETING_COORDINATOR_ID)
    setContentResult(null)
    setSeoResult(null)
    setGraphicsResult(null)
    setCoordinatorResult(null)
    setGeneratedImages([])

    try {
      const campaignBrief = `Campaign Brief:
Topic: ${topic}
Content Type: ${contentType}
Target Audience: ${targetAudience}
Primary Keywords: ${keywords}
Brand Notes: ${brandNotes}

Please create a complete marketing campaign with content, SEO optimization, and visual assets.`

      const managerResult = await callAIAgent(campaignBrief, MARKETING_COORDINATOR_ID)

      if (managerResult?.response?.result) {
        const coordinatorData = managerResult.response.result as MarketingCoordinatorResponse
        setCoordinatorResult(coordinatorData)

        // Extract images from manager module_outputs
        const managerImages = Array.isArray(managerResult?.module_outputs?.artifact_files)
          ? managerResult.module_outputs.artifact_files.map((f: ArtifactFile) => f.file_url)
          : []

        setGeneratedImages(managerImages)

        // Save to campaigns
        const newCampaign: Campaign = {
          id: Date.now().toString(),
          name: coordinatorData?.campaign_name ?? topic,
          date: new Date().toISOString().split('T')[0],
          type: contentType.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
          status: coordinatorData?.campaign_readiness ?? 'Complete',
          thumbnail: managerImages[0] ?? undefined,
          coordinatorData,
          images: managerImages,
        }

        setCampaigns(prev => [newCampaign, ...prev])
      }

      // Also call individual agents for detailed data
      setActiveAgentId(CONTENT_WRITER_ID)
      const contentPrompt = `Create marketing content for:
Topic: ${topic}
Type: ${contentType}
Audience: ${targetAudience}
Keywords: ${keywords}
Brand: ${brandNotes}`

      const contentResponse = await callAIAgent(contentPrompt, CONTENT_WRITER_ID)
      if (contentResponse?.response?.result) {
        setContentResult(contentResponse.response.result as ContentWriterResponse)
      }

      setActiveAgentId(SEO_ANALYST_ID)
      const seoPrompt = `Analyze SEO for:
Topic: ${topic}
Keywords: ${keywords}
Target Audience: ${targetAudience}`

      const seoResponse = await callAIAgent(seoPrompt, SEO_ANALYST_ID)
      if (seoResponse?.response?.result) {
        setSeoResult(seoResponse.response.result as SEOAnalystResponse)
      }

      setActiveAgentId(GRAPHICS_GENERATOR_ID)
      const graphicsPrompt = `Create marketing visuals for:
Topic: ${topic}
Content Type: ${contentType}
Brand: ${brandNotes}
Style: Modern, professional, eye-catching`

      const graphicsResponse = await callAIAgent(graphicsPrompt, GRAPHICS_GENERATOR_ID)
      if (graphicsResponse?.response?.result) {
        setGraphicsResult(graphicsResponse.response.result as GraphicsGeneratorResponse)

        // Extract images from graphics agent
        const graphicsImages = Array.isArray(graphicsResponse?.module_outputs?.artifact_files)
          ? graphicsResponse.module_outputs.artifact_files.map((f: ArtifactFile) => f.file_url)
          : []

        setGeneratedImages(prev => [...prev, ...graphicsImages])
      }

    } catch (error) {
      console.error('Campaign generation failed:', error)
      alert('Failed to generate campaign. Please try again.')
    } finally {
      setIsGenerating(false)
      setActiveAgentId(null)
    }
  }

  const handleRegenerateGraphic = async (index: number) => {
    setActiveAgentId(GRAPHICS_GENERATOR_ID)
    try {
      const graphicsPrompt = `Create a marketing visual variation for:
Topic: ${topic}
Content Type: ${contentType}
Brand: ${brandNotes}
Style: Modern, professional, eye-catching - create a different variation`

      const graphicsResponse = await callAIAgent(graphicsPrompt, GRAPHICS_GENERATOR_ID)

      if (graphicsResponse?.response?.result) {
        const graphicsImages = Array.isArray(graphicsResponse?.module_outputs?.artifact_files)
          ? graphicsResponse.module_outputs.artifact_files.map((f: ArtifactFile) => f.file_url)
          : []

        if (graphicsImages.length > 0) {
          setGeneratedImages(prev => {
            const newImages = [...prev]
            newImages[index] = graphicsImages[0]
            return newImages
          })
        }
      }
    } catch (error) {
      console.error('Failed to regenerate graphic:', error)
    } finally {
      setActiveAgentId(null)
    }
  }

  const filteredCampaigns = campaigns.filter(campaign => {
    const matchesSearch = campaign.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         campaign.type.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesType = filterType === 'all' || campaign.type.toLowerCase().includes(filterType.toLowerCase())
    return matchesSearch && matchesType
  })

  const getSEOScoreColor = (score: number) => {
    if (score >= 75) return 'text-green-600'
    if (score >= 50) return 'text-amber-600'
    return 'text-red-600'
  }

  const getSEOScoreBg = (score: number) => {
    if (score >= 75) return 'bg-green-100 border-green-300'
    if (score >= 50) return 'bg-amber-100 border-amber-300'
    return 'bg-red-100 border-red-300'
  }

  return (
    <div style={THEME_VARS} className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card/75 backdrop-blur-md border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-xl flex items-center justify-center shadow-lg">
                <FiTrendingUp className="text-primary-foreground text-xl" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground tracking-tight">Marketing Command Center</h1>
                <p className="text-sm text-muted-foreground">AI-Powered Campaign Creation</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 bg-secondary/50 rounded-lg px-3 py-2">
                <span className="text-sm font-medium text-secondary-foreground">Sample Data</span>
                <button
                  onClick={() => setSampleDataMode(!sampleDataMode)}
                  className={`relative w-12 h-6 rounded-full transition-colors ${
                    sampleDataMode ? 'bg-primary' : 'bg-muted'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow-md transition-transform ${
                      sampleDataMode ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex space-x-2 mt-4">
            <button
              onClick={() => setCurrentScreen('dashboard')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                currentScreen === 'dashboard'
                  ? 'bg-primary text-primary-foreground shadow-md'
                  : 'text-muted-foreground hover:bg-secondary/50'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setCurrentScreen('creator')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                currentScreen === 'creator'
                  ? 'bg-primary text-primary-foreground shadow-md'
                  : 'text-muted-foreground hover:bg-secondary/50'
              }`}
            >
              Campaign Creator
            </button>
            <button
              onClick={() => setCurrentScreen('history')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
                currentScreen === 'history'
                  ? 'bg-primary text-primary-foreground shadow-md'
                  : 'text-muted-foreground hover:bg-secondary/50'
              }`}
            >
              Campaign History
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8 pb-20">
        {/* Dashboard Screen */}
        {currentScreen === 'dashboard' && (
          <div className="space-y-8">
            {/* Metrics Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-card/75 backdrop-blur-md border border-white/20 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm text-muted-foreground font-medium mb-2">Total Campaigns</p>
                    <p className="text-4xl font-bold text-foreground">{campaigns.length}</p>
                  </div>
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <FiTrendingUp className="text-primary text-xl" />
                  </div>
                </div>
              </div>

              <div className="bg-card/75 backdrop-blur-md border border-white/20 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm text-muted-foreground font-medium mb-2">Content Pieces</p>
                    <p className="text-4xl font-bold text-foreground">
                      {campaigns.reduce((sum, c) => sum + (c?.coordinatorData?.total_assets_created ?? 0), 0)}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
                    <FiFileText className="text-accent text-xl" />
                  </div>
                </div>
              </div>

              <div className="bg-card/75 backdrop-blur-md border border-white/20 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm text-muted-foreground font-medium mb-2">Graphics Created</p>
                    <p className="text-4xl font-bold text-foreground">
                      {campaigns.reduce((sum, c) => sum + ((c?.images?.length ?? 0)), 0)}
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                    <FiImage className="text-primary text-xl" />
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Campaigns */}
            <div className="bg-card/75 backdrop-blur-md border border-white/20 rounded-xl p-6 shadow-lg">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-foreground">Recent Campaigns</h2>
                <button
                  onClick={() => setCurrentScreen('history')}
                  className="text-primary hover:text-primary/80 text-sm font-medium transition-colors"
                >
                  View All →
                </button>
              </div>

              {campaigns.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <FiFileText className="text-muted-foreground text-2xl" />
                  </div>
                  <p className="text-muted-foreground mb-4">No campaigns yet</p>
                  <button
                    onClick={() => setCurrentScreen('creator')}
                    className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium shadow-md hover:shadow-lg transition-all"
                  >
                    Create Your First Campaign
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {campaigns.slice(0, 6).map((campaign) => (
                    <div
                      key={campaign.id}
                      className="bg-secondary/30 rounded-xl overflow-hidden border border-border hover:shadow-lg transition-all cursor-pointer transform hover:scale-105"
                      onClick={() => setCurrentScreen('history')}
                    >
                      {campaign.thumbnail && (
                        <div className="h-32 bg-muted relative">
                          <img
                            src={campaign.thumbnail}
                            alt={campaign.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="p-4">
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="font-semibold text-foreground text-sm line-clamp-2">{campaign.name}</h3>
                          <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full whitespace-nowrap ml-2">
                            {campaign.type}
                          </span>
                        </div>
                        <div className="flex items-center text-xs text-muted-foreground">
                          <FiCalendar className="mr-1" />
                          {campaign.date}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="bg-gradient-to-br from-primary to-accent rounded-xl p-8 shadow-xl text-center">
              <h2 className="text-2xl font-bold text-white mb-3">Ready to Launch Your Next Campaign?</h2>
              <p className="text-white/90 mb-6">Create complete marketing packages with AI-powered content, SEO, and visuals</p>
              <button
                onClick={() => setCurrentScreen('creator')}
                className="px-8 py-4 bg-white text-primary rounded-lg font-bold shadow-lg hover:shadow-xl transition-all transform hover:scale-105 inline-flex items-center space-x-2"
              >
                <FiPlus className="text-xl" />
                <span>New Campaign</span>
              </button>
            </div>
          </div>
        )}

        {/* Campaign Creator Screen */}
        {currentScreen === 'creator' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Input Form */}
            <div className="bg-card/75 backdrop-blur-md border border-white/20 rounded-xl p-6 shadow-lg">
              <h2 className="text-2xl font-bold text-foreground mb-6">Campaign Brief</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Campaign Topic <span className="text-primary">*</span>
                  </label>
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g., Q3 Product Launch"
                    className="w-full px-4 py-3 bg-background border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-ring text-foreground"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Content Type <span className="text-primary">*</span>
                  </label>
                  <select
                    value={contentType}
                    onChange={(e) => setContentType(e.target.value)}
                    className="w-full px-4 py-3 bg-background border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-ring text-foreground"
                  >
                    <option value="blog_post">Blog Post</option>
                    <option value="social_media">Social Media</option>
                    <option value="email">Email Campaign</option>
                    <option value="ad_copy">Ad Copy</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Target Audience <span className="text-primary">*</span>
                  </label>
                  <textarea
                    value={targetAudience}
                    onChange={(e) => setTargetAudience(e.target.value)}
                    placeholder="Describe your target audience..."
                    rows={3}
                    className="w-full px-4 py-3 bg-background border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-ring text-foreground resize-none"
                  />
                  <p className="text-xs text-muted-foreground mt-1">{targetAudience.length} characters</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Primary Keywords <span className="text-primary">*</span>
                  </label>
                  <input
                    type="text"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="keyword1, keyword2, keyword3"
                    className="w-full px-4 py-3 bg-background border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-ring text-foreground"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Brand Notes</label>
                  <textarea
                    value={brandNotes}
                    onChange={(e) => setBrandNotes(e.target.value)}
                    placeholder="Brand voice, guidelines, special requirements..."
                    rows={3}
                    className="w-full px-4 py-3 bg-background border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-ring text-foreground resize-none"
                  />
                  <p className="text-xs text-muted-foreground mt-1">{brandNotes.length} characters</p>
                </div>

                <button
                  onClick={handleGenerateCampaign}
                  disabled={isGenerating}
                  className="w-full px-6 py-4 bg-gradient-to-r from-primary to-accent text-white rounded-lg font-bold shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                >
                  {isGenerating ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
                      <span>Generating Campaign...</span>
                    </>
                  ) : (
                    <>
                      <FiPlus className="text-xl" />
                      <span>Generate Campaign Assets</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Results Panel */}
            <div className="space-y-6">
              {/* Coordinator Summary */}
              {coordinatorResult && (
                <div className="bg-card/75 backdrop-blur-md border border-white/20 rounded-xl p-6 shadow-lg">
                  <h3 className="text-lg font-bold text-foreground mb-4 flex items-center">
                    <FiCheck className="text-primary mr-2" />
                    Campaign Summary
                  </h3>
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Campaign Name</p>
                      <p className="text-foreground font-semibold">{coordinatorResult?.campaign_name ?? 'Untitled'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-2">Summary</p>
                      {renderMarkdown(coordinatorResult?.campaign_summary ?? '')}
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="bg-secondary/30 rounded-lg p-3 text-center">
                        <p className="text-2xl font-bold text-foreground">{coordinatorResult?.total_assets_created ?? 0}</p>
                        <p className="text-xs text-muted-foreground">Total Assets</p>
                      </div>
                      <div className="bg-secondary/30 rounded-lg p-3 text-center">
                        <p className="text-2xl font-bold text-foreground">{coordinatorResult?.seo_optimization?.seo_score_average ?? 0}</p>
                        <p className="text-xs text-muted-foreground">SEO Score</p>
                      </div>
                      <div className="bg-secondary/30 rounded-lg p-3 text-center">
                        <p className="text-2xl font-bold text-foreground">{coordinatorResult?.visual_assets?.social_graphics ?? 0}</p>
                        <p className="text-xs text-muted-foreground">Graphics</p>
                      </div>
                    </div>
                    {Array.isArray(coordinatorResult?.next_steps) && coordinatorResult.next_steps.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Next Steps</p>
                        <ul className="space-y-1">
                          {coordinatorResult.next_steps.map((step, idx) => (
                            <li key={idx} className="text-sm text-foreground flex items-start">
                              <FiCheck className="text-primary mr-2 mt-0.5 flex-shrink-0" />
                              <span>{step}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Content Output */}
              {contentResult && (
                <div className="bg-card/75 backdrop-blur-md border border-white/20 rounded-xl p-6 shadow-lg">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold text-foreground flex items-center">
                      <FiFileText className="text-accent mr-2" />
                      Content Output
                    </h3>
                    <span className="text-xs bg-accent/10 text-accent px-3 py-1 rounded-full">
                      {contentResult?.word_count ?? 0} words
                    </span>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1">Headline</p>
                      <p className="text-lg font-bold text-foreground">{contentResult?.headline ?? ''}</p>
                    </div>

                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-2">Body</p>
                      <div className="bg-background/50 rounded-lg p-4 max-h-64 overflow-y-auto">
                        {renderMarkdown(contentResult?.body ?? '')}
                      </div>
                    </div>

                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1">Call to Action</p>
                      <p className="text-foreground font-semibold">{contentResult?.cta ?? ''}</p>
                    </div>

                    {Array.isArray(contentResult?.key_messages) && contentResult.key_messages.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Key Messages</p>
                        <div className="flex flex-wrap gap-2">
                          {contentResult.key_messages.map((msg, idx) => (
                            <span key={idx} className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-medium">
                              {msg}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {contentResult?.platform_variations && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Platform Variations</p>
                        <div className="space-y-2">
                          {Object.entries(contentResult.platform_variations).map(([platform, text]) => (
                            <div key={platform} className="bg-secondary/30 rounded-lg p-3">
                              <p className="text-xs font-semibold text-foreground mb-1 capitalize">{platform}</p>
                              <p className="text-sm text-foreground">{text as string}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SEO Analysis */}
              {seoResult && (
                <div className="bg-card/75 backdrop-blur-md border border-white/20 rounded-xl p-6 shadow-lg">
                  <h3 className="text-lg font-bold text-foreground mb-4 flex items-center">
                    <FiSearch className="text-primary mr-2" />
                    SEO Analysis
                  </h3>

                  <div className="space-y-4">
                    <div className="flex items-center justify-center">
                      <div className={`w-32 h-32 rounded-full border-4 flex flex-col items-center justify-center ${getSEOScoreBg(seoResult?.seo_score ?? 0)}`}>
                        <p className={`text-4xl font-bold ${getSEOScoreColor(seoResult?.seo_score ?? 0)}`}>
                          {seoResult?.seo_score ?? 0}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">SEO Score</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-secondary/30 rounded-lg p-3">
                        <p className="text-xs text-muted-foreground mb-1">Readability</p>
                        <p className="text-xl font-bold text-foreground">{seoResult?.readability_score ?? 0}</p>
                      </div>
                      <div className="bg-secondary/30 rounded-lg p-3">
                        <p className="text-xs text-muted-foreground mb-1">Keyword Density</p>
                        <p className="text-xl font-bold text-foreground">{((seoResult?.keyword_density ?? 0) * 100).toFixed(1)}%</p>
                      </div>
                    </div>

                    {Array.isArray(seoResult?.primary_keywords) && seoResult.primary_keywords.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Primary Keywords</p>
                        <div className="flex flex-wrap gap-2">
                          {seoResult.primary_keywords.map((kw, idx) => (
                            <span key={idx} className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-medium">
                              {kw}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1">Meta Title</p>
                      <p className="text-sm text-foreground bg-background/50 rounded-lg p-2">{seoResult?.meta_title ?? ''}</p>
                    </div>

                    <div>
                      <p className="text-sm font-medium text-muted-foreground mb-1">Meta Description</p>
                      <p className="text-sm text-foreground bg-background/50 rounded-lg p-2">{seoResult?.meta_description ?? ''}</p>
                    </div>

                    {Array.isArray(seoResult?.recommendations) && seoResult.recommendations.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Recommendations</p>
                        <ul className="space-y-2">
                          {seoResult.recommendations.map((rec, idx) => (
                            <li key={idx} className="flex items-start text-sm">
                              <FiCheck className="text-primary mr-2 mt-0.5 flex-shrink-0" />
                              <span className="text-foreground">{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Graphics Gallery */}
              {generatedImages.length > 0 && (
                <div className="bg-card/75 backdrop-blur-md border border-white/20 rounded-xl p-6 shadow-lg">
                  <h3 className="text-lg font-bold text-foreground mb-4 flex items-center">
                    <FiImage className="text-primary mr-2" />
                    Graphics Gallery ({generatedImages.length})
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {generatedImages.map((imageUrl, idx) => (
                      <div key={idx} className="group relative bg-secondary/30 rounded-lg overflow-hidden border border-border">
                        <div className="aspect-square relative">
                          <img
                            src={imageUrl}
                            alt={`Generated graphic ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-2">
                            <a
                              href={imageUrl}
                              download
                              className="p-2 bg-white rounded-lg hover:bg-gray-100 transition-colors"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <FiDownload className="text-foreground" />
                            </a>
                            <button
                              onClick={() => handleRegenerateGraphic(idx)}
                              className="p-2 bg-white rounded-lg hover:bg-gray-100 transition-colors"
                            >
                              <FiRefreshCw className="text-foreground" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {graphicsResult && (
                    <div className="mt-4 p-4 bg-secondary/30 rounded-lg">
                      <p className="text-xs text-muted-foreground mb-2">Design Details</p>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <span className="text-muted-foreground">Style:</span>
                          <span className="text-foreground ml-2 font-medium">{graphicsResult?.style ?? 'N/A'}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Platform:</span>
                          <span className="text-foreground ml-2 font-medium">{graphicsResult?.platform ?? 'N/A'}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Empty state */}
              {!isGenerating && !coordinatorResult && !contentResult && !seoResult && (
                <div className="bg-card/75 backdrop-blur-md border border-white/20 rounded-xl p-12 shadow-lg text-center">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <FiAlertCircle className="text-muted-foreground text-2xl" />
                  </div>
                  <p className="text-muted-foreground mb-2">Campaign results will appear here</p>
                  <p className="text-sm text-muted-foreground">Fill in the campaign brief and click Generate</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Campaign History Screen */}
        {currentScreen === 'history' && (
          <div className="space-y-6">
            {/* Filters */}
            <div className="bg-card/75 backdrop-blur-md border border-white/20 rounded-xl p-6 shadow-lg">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="relative">
                  <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search campaigns..."
                    className="w-full pl-10 pr-4 py-3 bg-background border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-ring text-foreground"
                  />
                </div>

                <div className="relative">
                  <FiFilter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
                  <select
                    value={filterType}
                    onChange={(e) => setFilterType(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-background border border-input rounded-lg focus:outline-none focus:ring-2 focus:ring-ring text-foreground appearance-none"
                  >
                    <option value="all">All Types</option>
                    <option value="blog">Blog Post</option>
                    <option value="social">Social Media</option>
                    <option value="email">Email</option>
                    <option value="ad">Ad Copy</option>
                  </select>
                </div>

                <div className="flex items-center justify-end">
                  <span className="text-sm text-muted-foreground">
                    {filteredCampaigns.length} campaign{filteredCampaigns.length !== 1 ? 's' : ''} found
                  </span>
                </div>
              </div>
            </div>

            {/* Campaigns List */}
            <div className="bg-card/75 backdrop-blur-md border border-white/20 rounded-xl shadow-lg overflow-hidden">
              {filteredCampaigns.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <FiFileText className="text-muted-foreground text-2xl" />
                  </div>
                  <p className="text-muted-foreground mb-2">No campaigns found</p>
                  <p className="text-sm text-muted-foreground mb-4">
                    {searchQuery || filterType !== 'all' ? 'Try adjusting your filters' : 'Create your first campaign to get started'}
                  </p>
                  {!searchQuery && filterType === 'all' && (
                    <button
                      onClick={() => setCurrentScreen('creator')}
                      className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium shadow-md hover:shadow-lg transition-all"
                    >
                      Create Campaign
                    </button>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {filteredCampaigns.map((campaign) => (
                    <div key={campaign.id} className="hover:bg-secondary/20 transition-colors">
                      <div
                        className="p-4 cursor-pointer"
                        onClick={() => setExpandedCampaignId(expandedCampaignId === campaign.id ? null : campaign.id)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-4 flex-1">
                            {campaign.thumbnail && (
                              <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                                <img
                                  src={campaign.thumbnail}
                                  alt={campaign.name}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <h3 className="font-semibold text-foreground truncate">{campaign.name}</h3>
                              <div className="flex items-center space-x-4 mt-1">
                                <span className="text-sm text-muted-foreground flex items-center">
                                  <FiCalendar className="mr-1" />
                                  {campaign.date}
                                </span>
                                <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                                  {campaign.type}
                                </span>
                                <span className="text-xs bg-accent/10 text-accent px-2 py-1 rounded-full">
                                  {campaign.status}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                alert('Duplicate functionality')
                              }}
                              className="p-2 text-muted-foreground hover:text-foreground hover:bg-secondary/50 rounded-lg transition-colors"
                            >
                              <FiRefreshCw />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                if (confirm('Delete this campaign?')) {
                                  setCampaigns(prev => prev.filter(c => c.id !== campaign.id))
                                }
                              }}
                              className="p-2 text-muted-foreground hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            >
                              <FiAlertCircle />
                            </button>
                          </div>
                        </div>
                      </div>

                      {expandedCampaignId === campaign.id && (
                        <div className="px-4 pb-4 border-t border-border bg-secondary/10">
                          <div className="pt-4 space-y-3">
                            {campaign?.coordinatorData?.campaign_summary && (
                              <div>
                                <p className="text-sm font-medium text-muted-foreground mb-1">Summary</p>
                                <div className="text-sm text-foreground">{renderMarkdown(campaign.coordinatorData.campaign_summary)}</div>
                              </div>
                            )}

                            {Array.isArray(campaign?.images) && campaign.images.length > 0 && (
                              <div>
                                <p className="text-sm font-medium text-muted-foreground mb-2">Assets ({campaign.images.length})</p>
                                <div className="flex space-x-2 overflow-x-auto">
                                  {campaign.images.map((img, idx) => (
                                    <div key={idx} className="w-24 h-24 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                                      <img src={img} alt={`Asset ${idx + 1}`} className="w-full h-full object-cover" />
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Agent Status Footer */}
      <footer className="fixed bottom-0 left-0 right-0 bg-card/90 backdrop-blur-md border-t border-border shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-3">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground font-medium">Powered by AI Agents:</p>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${activeAgentId === CONTENT_WRITER_ID ? 'bg-primary animate-pulse' : 'bg-muted'}`} />
                <span className="text-xs text-foreground">Content Writer</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${activeAgentId === SEO_ANALYST_ID ? 'bg-primary animate-pulse' : 'bg-muted'}`} />
                <span className="text-xs text-foreground">SEO Analyst</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${activeAgentId === GRAPHICS_GENERATOR_ID ? 'bg-primary animate-pulse' : 'bg-muted'}`} />
                <span className="text-xs text-foreground">Graphics Generator</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className={`w-2 h-2 rounded-full ${activeAgentId === MARKETING_COORDINATOR_ID ? 'bg-accent animate-pulse' : 'bg-muted'}`} />
                <span className="text-xs text-foreground font-semibold">Marketing Coordinator</span>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
