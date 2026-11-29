import { useEffect, useState } from 'react'
import { MinusOutlined, BorderOutlined, SwitcherOutlined, CloseOutlined } from '@ant-design/icons'
import logoPic from '../assets/logo.png'
import './TitleBar.css'

// 无边框窗口的自定义标题栏：左边图标+标题（可拖动），右边最小化/最大化/关闭
export default function TitleBar() {
  const [yiZuidahua, setYiZuidahua] = useState(false)

  useEffect(() => {
    window.api?.windowIsMaximized?.().then((zhuangtai) => setYiZuidahua(Boolean(zhuangtai)))
    const quxiao = window.api?.onMaximizedChange?.((zhuangtai) => setYiZuidahua(zhuangtai))
    return () => {
      if (typeof quxiao === 'function') quxiao()
    }
  }, [])

  return (
    <div className="biaotilan">
      <div className="biaotilan-zuo">
        <img className="biaotilan-logo" src={logoPic} alt="USY" />
        <span className="biaotilan-wenzi">USY 项目制教学桌面工作平台</span>
      </div>

      <div className="biaotilan-anniu">
        <button
          type="button"
          className="biaotilan-btn"
          title="最小化"
          onClick={() => window.api?.windowMinimize?.()}
        >
          <MinusOutlined />
        </button>
        <button
          type="button"
          className="biaotilan-btn"
          title={yiZuidahua ? '向下还原' : '最大化'}
          onClick={() => window.api?.windowToggleMaximize?.()}
        >
          {yiZuidahua ? <SwitcherOutlined /> : <BorderOutlined />}
        </button>
        <button
          type="button"
          className="biaotilan-btn biaotilan-btn-guanbi"
          title="关闭"
          onClick={() => window.api?.windowClose?.()}
        >
          <CloseOutlined />
        </button>
      </div>
    </div>
  )
}
